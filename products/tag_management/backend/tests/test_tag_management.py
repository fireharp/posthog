from typing import Any

from posthog.test.base import APIBaseTest
from unittest.mock import patch

from rest_framework import status

from posthog.models.remote_config import RemoteConfig
from posthog.tasks.remote_config import update_team_remote_config

from products.tag_management.backend.logic import (
    create_version_from_workspace,
    get_or_create_default_workspace,
    publish_version,
)
from products.tag_management.backend.models import TagPublication, TagVersion


def tag_config(pixel_url: str = "https://pixel.example/purchase") -> dict[str, Any]:
    return {
        "version": 1,
        "diagnostics": {"enabled": True},
        "triggers": [
            {
                "id": "purchase-trigger",
                "source": "event",
                "enabled": True,
                "conditions": [{"path": "event", "op": "eq", "value": "purchase"}],
            },
            {
                "id": "disabled-trigger",
                "source": "event",
                "enabled": False,
                "conditions": [{"path": "event", "op": "eq", "value": "ignored"}],
            },
        ],
        "tags": [
            {
                "id": "browser-pixel",
                "name": "Browser pixel",
                "delivery": "browser",
                "enabled": True,
                "triggerIds": ["purchase-trigger"],
                "action": {"type": "image", "url": pixel_url},
            },
            {
                "id": "server-only",
                "name": "Server only",
                "delivery": "server",
                "enabled": True,
                "triggerIds": ["purchase-trigger"],
                "action": {"type": "server_conversion", "destination": "meta", "payloadMapping": {}},
            },
            {
                "id": "disabled-tag",
                "name": "Disabled tag",
                "delivery": "browser",
                "enabled": False,
                "triggerIds": ["purchase-trigger"],
                "action": {"type": "image", "url": "https://pixel.example/disabled"},
            },
            {
                "id": "unsafe-browser-tag",
                "name": "Unsafe browser tag",
                "delivery": "browser",
                "enabled": True,
                "triggerIds": ["purchase-trigger"],
                "action": {"type": "custom_html", "html": "<script>alert('no')</script>"},
            },
        ],
    }


class TestTagManagementBackend(APIBaseTest):
    def test_workspace_update_creates_unpublished_draft_state(self) -> None:
        response = self.client.patch(
            f"/api/projects/{self.team.id}/tag_management/workspace",
            data={"draft_config": tag_config(), "name": "Default workspace"},
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK, response.json()
        assert response.json()["draft_config"]["tags"][0]["id"] == "browser-pixel"

        published_response = self.client.get(f"/api/projects/{self.team.id}/tag_management/published_config")
        assert published_response.status_code == status.HTTP_200_OK, published_response.json()
        assert published_response.json()["config"] is None

    @patch("posthog.tasks.remote_config.update_team_remote_config.delay")
    def test_create_version_and_publish_moves_live_pointer(self, mock_update_remote_config) -> None:
        workspace = get_or_create_default_workspace(self.team, self.user)
        workspace.draft_config = tag_config()
        workspace.save()

        create_response = self.client.post(
            f"/api/projects/{self.team.id}/tag_management/versions",
            data={"name": "Initial publish", "description": "First version"},
            format="json",
        )

        assert create_response.status_code == status.HTTP_201_CREATED, create_response.json()
        version_id = create_response.json()["id"]
        version = TagVersion.objects.for_team(self.team.id).get(id=version_id)
        assert version.version_number == 1
        assert [tag["id"] for tag in version.compiled_config["tags"]] == ["browser-pixel"]

        publish_response = self.client.post(
            f"/api/projects/{self.team.id}/tag_management/versions/{version_id}/publish",
            data={"environment": TagPublication.Environment.LIVE},
            format="json",
        )

        assert publish_response.status_code == status.HTTP_200_OK, publish_response.json()
        assert publish_response.json()["environment"] == TagPublication.Environment.LIVE
        mock_update_remote_config.assert_called_once_with(self.team.id)

    def test_restore_version_to_workspace(self) -> None:
        workspace = get_or_create_default_workspace(self.team, self.user)
        workspace.draft_config = tag_config("https://pixel.example/v1")
        workspace.save()
        version = create_version_from_workspace(self.team, workspace, name="Version 1", user=self.user)

        workspace.draft_config = tag_config("https://pixel.example/v2")
        workspace.save()

        response = self.client.post(
            f"/api/projects/{self.team.id}/tag_management/versions/{version.id}/restore_to_workspace",
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK, response.json()
        assert response.json()["draft_config"]["tags"][0]["action"]["url"] == "https://pixel.example/v1"

    def test_remote_config_includes_only_live_published_config(self) -> None:
        update_team_remote_config(self.team.id)
        remote_config = RemoteConfig.objects.get(team=self.team)
        assert "tagManagement" not in remote_config.config

        workspace = get_or_create_default_workspace(self.team, self.user)
        workspace.draft_config = tag_config("https://pixel.example/v1")
        workspace.save()
        version = create_version_from_workspace(self.team, workspace, name="Version 1", user=self.user)
        publish_version(self.team, version, environment=TagPublication.Environment.LIVE, user=self.user)

        update_team_remote_config(self.team.id)
        remote_config.refresh_from_db()
        tag_management_config = remote_config.config["tagManagement"]

        assert tag_management_config["version"] == 1
        assert tag_management_config["publication"]["versionId"] == str(version.id)
        assert tag_management_config["publication"]["versionNumber"] == 1
        assert tag_management_config["publication"]["environment"] == TagPublication.Environment.LIVE
        assert tag_management_config["publication"]["isPreview"] is False
        assert [tag["id"] for tag in tag_management_config["tags"]] == ["browser-pixel"]

    def test_preview_publication_is_labeled_and_not_emitted_as_live(self) -> None:
        workspace = get_or_create_default_workspace(self.team, self.user)
        workspace.draft_config = tag_config("https://pixel.example/preview")
        workspace.save()
        version = create_version_from_workspace(self.team, workspace, name="Preview version", user=self.user)
        publish_version(self.team, version, environment=TagPublication.Environment.PREVIEW, user=self.user)

        update_team_remote_config(self.team.id)
        remote_config = RemoteConfig.objects.get(team=self.team)
        assert "tagManagement" not in remote_config.config

        response = self.client.get(
            f"/api/projects/{self.team.id}/tag_management/published_config",
            data={"environment": TagPublication.Environment.PREVIEW},
        )

        assert response.status_code == status.HTTP_200_OK, response.json()
        preview_config = response.json()["config"]
        assert preview_config["publication"]["environment"] == TagPublication.Environment.PREVIEW
        assert preview_config["publication"]["isPreview"] is True
        assert [tag["id"] for tag in preview_config["tags"]] == ["browser-pixel"]

    def test_republishing_previous_version_rolls_back_live_config(self) -> None:
        workspace = get_or_create_default_workspace(self.team, self.user)
        workspace.draft_config = tag_config("https://pixel.example/v1")
        workspace.save()
        version_1 = create_version_from_workspace(self.team, workspace, name="Version 1", user=self.user)
        publish_version(self.team, version_1, environment=TagPublication.Environment.LIVE, user=self.user)

        workspace.draft_config = tag_config("https://pixel.example/v2")
        workspace.save()
        version_2 = create_version_from_workspace(self.team, workspace, name="Version 2", user=self.user)
        publish_version(self.team, version_2, environment=TagPublication.Environment.LIVE, user=self.user)
        publish_version(self.team, version_1, environment=TagPublication.Environment.LIVE, user=self.user)

        update_team_remote_config(self.team.id)
        remote_config = RemoteConfig.objects.get(team=self.team)

        tag_management_config = remote_config.config["tagManagement"]
        assert tag_management_config["publication"]["versionId"] == str(version_1.id)
        assert tag_management_config["tags"][0]["action"]["url"] == "https://pixel.example/v1"
