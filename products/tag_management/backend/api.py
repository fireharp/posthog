from typing import Any

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiResponse, extend_schema_field
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response

from posthog.api.mixins import ValidatedRequest, validated_request
from posthog.api.routing import TeamAndOrgViewSetMixin

from products.tag_management.backend.logic import (
    create_version_from_workspace,
    get_or_create_default_workspace,
    get_published_config,
    publish_version,
    restore_version_to_workspace,
)
from products.tag_management.backend.models import TagPublication, TagVersion, TagWorkspace


@extend_schema_field(OpenApiTypes.OBJECT)
class TagManagementConfigField(serializers.JSONField):
    pass


class TagWorkspaceSerializer(serializers.ModelSerializer):
    draft_config = TagManagementConfigField(
        help_text="Mutable workspace draft config for tags, triggers, and diagnostics."
    )

    class Meta:
        model = TagWorkspace
        fields = ["id", "name", "draft_config", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]
        extra_kwargs = {
            "name": {"help_text": "Workspace display name."},
        }


class TagWorkspaceUpdateSerializer(serializers.Serializer):
    name = serializers.CharField(
        required=False,
        max_length=200,
        help_text="Workspace display name.",
    )
    draft_config = TagManagementConfigField(
        required=False,
        help_text="Mutable workspace draft config for tags, triggers, and diagnostics.",
    )


class TagVersionCreateSerializer(serializers.Serializer):
    name = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=200,
        help_text="Optional human-readable version name.",
    )
    description = serializers.CharField(
        required=False,
        allow_blank=True,
        help_text="Optional version description or release notes.",
    )


class TagPublicationRequestSerializer(serializers.Serializer):
    environment = serializers.ChoiceField(
        choices=TagPublication.Environment.choices,
        help_text="Target publication environment.",
    )


class TagPublishedConfigQuerySerializer(serializers.Serializer):
    environment = serializers.ChoiceField(
        required=False,
        choices=TagPublication.Environment.choices,
        default=TagPublication.Environment.LIVE,
        help_text="Published environment to read.",
    )


class TagPublishedConfigSerializer(serializers.Serializer):
    config = TagManagementConfigField(
        allow_null=True,
        help_text="Compiled SDK tag management config for the requested environment, or null when unpublished.",
    )


class TagVersionSerializer(serializers.ModelSerializer):
    source_config = TagManagementConfigField(help_text="Immutable source workspace config captured for this version.")
    compiled_config = TagManagementConfigField(help_text="Immutable browser-safe SDK config compiled for this version.")

    class Meta:
        model = TagVersion
        fields = [
            "id",
            "workspace_id",
            "version_number",
            "name",
            "description",
            "source_config",
            "compiled_config",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields
        extra_kwargs = {
            "workspace_id": {"help_text": "Workspace that produced this version."},
            "version_number": {"help_text": "Monotonic version number within the team."},
            "name": {"help_text": "Human-readable version name."},
            "description": {"help_text": "Version description or release notes."},
        }


class TagPublicationSerializer(serializers.ModelSerializer):
    version = TagVersionSerializer(read_only=True)
    published_by_id = serializers.IntegerField(read_only=True, help_text="User ID that published this version.")

    class Meta:
        model = TagPublication
        fields = ["id", "environment", "version", "published_by_id", "published_at", "created_at", "updated_at"]
        read_only_fields = fields
        extra_kwargs = {
            "environment": {"help_text": "Publication environment."},
            "published_at": {"help_text": "Time this environment pointer was last updated."},
        }


class TagManagementViewSet(TeamAndOrgViewSetMixin, viewsets.ViewSet):
    permission_classes = [IsAuthenticated]
    scope_object = "project"

    def _get_version(self, version_id: str) -> TagVersion:
        try:
            return TagVersion.objects.for_team(self.team_id).get(id=version_id)
        except TagVersion.DoesNotExist as err:
            raise NotFound("Tag version not found") from err

    @action(methods=["GET", "PATCH"], detail=False, url_path="workspace")
    @validated_request(
        request_serializer=TagWorkspaceUpdateSerializer,
        responses={200: OpenApiResponse(response=TagWorkspaceSerializer)},
        summary="Read or update the default tag management workspace",
    )
    def workspace(self, request: ValidatedRequest, *args: Any, **kwargs: Any) -> Response:
        workspace = get_or_create_default_workspace(self.team, request.user)
        if request.method == "PATCH":
            if "name" in request.validated_data:
                workspace.name = request.validated_data["name"]
            if "draft_config" in request.validated_data:
                workspace.draft_config = request.validated_data["draft_config"]
            workspace.save()
        return Response(TagWorkspaceSerializer(workspace).data)

    @action(methods=["GET", "POST"], detail=False, url_path="versions")
    @validated_request(
        request_serializer=TagVersionCreateSerializer,
        responses={
            200: OpenApiResponse(response=TagVersionSerializer),
            201: OpenApiResponse(response=TagVersionSerializer),
        },
        summary="List tag management versions or create a new version",
    )
    def versions(self, request: ValidatedRequest, *args: Any, **kwargs: Any) -> Response:
        if request.method == "GET":
            versions = TagVersion.objects.for_team(self.team_id).order_by("-version_number")
            return Response(TagVersionSerializer(versions, many=True).data)

        workspace = get_or_create_default_workspace(self.team, request.user)
        version = create_version_from_workspace(
            self.team,
            workspace,
            name=request.validated_data.get("name", ""),
            description=request.validated_data.get("description", ""),
            user=request.user,
        )
        return Response(TagVersionSerializer(version).data, status=status.HTTP_201_CREATED)

    @action(methods=["POST"], detail=False, url_path=r"versions/(?P<version_id>[^/.]+)/publish")
    @validated_request(
        request_serializer=TagPublicationRequestSerializer,
        responses={200: OpenApiResponse(response=TagPublicationSerializer)},
        summary="Publish a tag management version",
    )
    def publish(self, request: ValidatedRequest, version_id: str, *args: Any, **kwargs: Any) -> Response:
        version = self._get_version(version_id)
        publication = publish_version(
            self.team,
            version,
            environment=request.validated_data["environment"],
            user=request.user,
        )
        return Response(TagPublicationSerializer(publication).data)

    @action(methods=["POST"], detail=False, url_path=r"versions/(?P<version_id>[^/.]+)/restore_to_workspace")
    @validated_request(
        responses={200: OpenApiResponse(response=TagWorkspaceSerializer)},
        summary="Restore a tag management version to the default workspace",
    )
    def restore_to_workspace(self, request: Request, version_id: str, *args: Any, **kwargs: Any) -> Response:
        version = self._get_version(version_id)
        workspace = restore_version_to_workspace(self.team, version, user=request.user)
        return Response(TagWorkspaceSerializer(workspace).data)

    @action(methods=["GET"], detail=False, url_path="published_config")
    @validated_request(
        query_serializer=TagPublishedConfigQuerySerializer,
        responses={200: OpenApiResponse(response=TagPublishedConfigSerializer)},
        summary="Read the compiled published tag management config",
    )
    def published_config(self, request: ValidatedRequest, *args: Any, **kwargs: Any) -> Response:
        environment = request.validated_query_data.get("environment", TagPublication.Environment.LIVE)
        return Response({"config": get_published_config(self.team_id, environment)})
