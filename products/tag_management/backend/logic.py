from __future__ import annotations

from copy import deepcopy
from typing import Any

from django.db import transaction
from django.utils import timezone

from rest_framework import serializers

from posthog.models.team import Team
from posthog.tasks.remote_config import update_team_remote_config

from products.tag_management.backend.models import TagPublication, TagVersion, TagWorkspace, default_workspace_config

TAG_SCHEMA_VERSION = 1
BROWSER_ACTION_TYPES = {"image", "fetch"}
BROWSER_DELIVERY_MODES = {"browser", "hybrid"}


def get_or_create_default_workspace(team: Team, user: Any | None = None) -> TagWorkspace:
    workspace, _ = TagWorkspace.objects.for_team(team.id).get_or_create(
        team=team,
        name="Default workspace",
        defaults={
            "draft_config": default_workspace_config(),
            "created_by": user if getattr(user, "is_authenticated", False) else None,
        },
    )
    return workspace


def validate_workspace_config(config: dict[str, Any]) -> None:
    triggers = config.get("triggers", [])
    tags = config.get("tags", [])

    if not isinstance(triggers, list):
        raise serializers.ValidationError({"draft_config": "triggers must be a list"})
    if not isinstance(tags, list):
        raise serializers.ValidationError({"draft_config": "tags must be a list"})

    trigger_ids = set()
    for trigger in triggers:
        if not isinstance(trigger, dict) or not trigger.get("id"):
            raise serializers.ValidationError({"draft_config": "each trigger must have an id"})
        trigger_ids.add(str(trigger["id"]))

    for tag in tags:
        if not isinstance(tag, dict) or not tag.get("id"):
            raise serializers.ValidationError({"draft_config": "each tag must have an id"})
        action = tag.get("action", {})
        if not isinstance(action, dict) or "type" not in action:
            raise serializers.ValidationError({"draft_config": f"tag {tag.get('id')} must have an action type"})
        tag_trigger_ids = tag.get("triggerIds", [])
        if not isinstance(tag_trigger_ids, list):
            raise serializers.ValidationError({"draft_config": f"tag {tag.get('id')} triggerIds must be a list"})
        missing_trigger_ids = [trigger_id for trigger_id in tag_trigger_ids if trigger_id not in trigger_ids]
        if missing_trigger_ids:
            raise serializers.ValidationError(
                {"draft_config": f"tag {tag.get('id')} references unknown triggers: {', '.join(missing_trigger_ids)}"}
            )


def compile_workspace_config(config: dict[str, Any]) -> dict[str, Any]:
    validate_workspace_config(config)

    enabled_triggers = {
        str(trigger["id"]): deepcopy(trigger)
        for trigger in config.get("triggers", [])
        if isinstance(trigger, dict) and trigger.get("enabled", True)
    }

    compiled_tags: list[dict[str, Any]] = []
    used_trigger_ids: set[str] = set()
    for tag in config.get("tags", []):
        if not isinstance(tag, dict) or not tag.get("enabled", True):
            continue
        if tag.get("delivery") not in BROWSER_DELIVERY_MODES:
            continue
        action = tag.get("action", {})
        if not isinstance(action, dict) or action.get("type") not in BROWSER_ACTION_TYPES:
            continue

        tag_trigger_ids = [trigger_id for trigger_id in tag.get("triggerIds", []) if trigger_id in enabled_triggers]
        if not tag_trigger_ids:
            continue

        compiled_tag = deepcopy(tag)
        compiled_tag["triggerIds"] = tag_trigger_ids
        compiled_tags.append(compiled_tag)
        used_trigger_ids.update(tag_trigger_ids)

    compiled_triggers = [trigger for trigger_id, trigger in enabled_triggers.items() if trigger_id in used_trigger_ids]
    return {
        "version": TAG_SCHEMA_VERSION,
        "triggers": compiled_triggers,
        "tags": compiled_tags,
        "diagnostics": deepcopy(config.get("diagnostics", {"enabled": False})),
    }


def create_version_from_workspace(
    team: Team, workspace: TagWorkspace, *, name: str = "", description: str = "", user: Any | None = None
) -> TagVersion:
    with transaction.atomic():
        locked_workspace = TagWorkspace.objects.for_team(team.id).select_for_update().get(id=workspace.id)
        compiled_config = compile_workspace_config(locked_workspace.draft_config)
        latest_version_number = (
            TagVersion.objects.for_team(team.id)
            .select_for_update()
            .order_by("-version_number")
            .values_list("version_number", flat=True)
            .first()
        )
        version_number = (latest_version_number or 0) + 1
        return TagVersion.objects.for_team(team.id).create(
            team=team,
            workspace=locked_workspace,
            version_number=version_number,
            name=name,
            description=description,
            source_config=deepcopy(locked_workspace.draft_config),
            compiled_config=compiled_config,
            created_by=user if getattr(user, "is_authenticated", False) else None,
        )


def build_published_config(publication: TagPublication) -> dict[str, Any]:
    compiled_config = deepcopy(publication.version.compiled_config)
    compiled_config["publication"] = {
        "versionId": str(publication.version_id),
        "versionNumber": publication.version.version_number,
        "environment": publication.environment,
        "publishedAt": publication.published_at.isoformat() if publication.published_at else timezone.now().isoformat(),
        "isPreview": publication.environment == TagPublication.Environment.PREVIEW,
    }
    return compiled_config


def get_published_config(team_id: int, environment: str = TagPublication.Environment.LIVE) -> dict[str, Any] | None:
    publication = (
        TagPublication.objects.for_team(team_id)
        .select_related("version")
        .filter(environment=environment)
        .order_by("-published_at")
        .first()
    )
    if publication is None:
        return None
    return build_published_config(publication)


def publish_version(team: Team, version: TagVersion, *, environment: str, user: Any | None = None) -> TagPublication:
    with transaction.atomic():
        publication, _ = TagPublication.objects.for_team(team.id).update_or_create(
            team=team,
            environment=environment,
            defaults={
                "version": version,
                "published_by": user if getattr(user, "is_authenticated", False) else None,
            },
        )

        if environment == TagPublication.Environment.LIVE:
            transaction.on_commit(lambda: update_team_remote_config.delay(team.id))

        return publication


def restore_version_to_workspace(team: Team, version: TagVersion, *, user: Any | None = None) -> TagWorkspace:
    workspace = get_or_create_default_workspace(team, user)
    workspace.draft_config = deepcopy(version.source_config)
    workspace.save(update_fields=["draft_config", "updated_at"])
    return workspace
