from typing import Any

from django.db import models

from posthog.models.scoping.root_mixin import TeamScopedRootMixin
from posthog.models.utils import CreatedMetaFields, UpdatedMetaFields, UUIDModel


def default_workspace_config() -> dict[str, Any]:
    return {
        "version": 1,
        "triggers": [],
        "tags": [],
        "diagnostics": {"enabled": False},
    }


class TagWorkspace(TeamScopedRootMixin, CreatedMetaFields, UpdatedMetaFields, UUIDModel):
    team = models.ForeignKey("posthog.Team", on_delete=models.CASCADE, related_name="+")
    name = models.CharField(max_length=200, default="Default workspace")
    draft_config = models.JSONField(default=default_workspace_config)

    class Meta:
        db_table = "tag_management_workspace"
        constraints = [
            models.UniqueConstraint(fields=["team", "name"], name="unique_tag_workspace_team_name"),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.team_id})"


class TagVersion(TeamScopedRootMixin, CreatedMetaFields, UpdatedMetaFields, UUIDModel):
    team = models.ForeignKey("posthog.Team", on_delete=models.CASCADE, related_name="+")
    workspace = models.ForeignKey("tag_management.TagWorkspace", on_delete=models.SET_NULL, null=True, related_name="+")
    version_number = models.PositiveIntegerField()
    name = models.CharField(max_length=200, blank=True, default="")
    description = models.TextField(blank=True, default="")
    source_config = models.JSONField(default=default_workspace_config)
    compiled_config = models.JSONField(default=default_workspace_config)

    class Meta:
        db_table = "tag_management_version"
        constraints = [
            models.UniqueConstraint(fields=["team", "version_number"], name="unique_tag_version_team_number"),
        ]

    def __str__(self) -> str:
        return f"v{self.version_number} ({self.team_id})"


class TagPublication(TeamScopedRootMixin, CreatedMetaFields, UpdatedMetaFields, UUIDModel):
    class Environment(models.TextChoices):
        LIVE = "live", "Live"
        PREVIEW = "preview", "Preview"

    team = models.ForeignKey("posthog.Team", on_delete=models.CASCADE, related_name="+")
    environment = models.CharField(max_length=64, choices=Environment.choices)
    version = models.ForeignKey("tag_management.TagVersion", on_delete=models.CASCADE, related_name="+")
    published_by = models.ForeignKey("posthog.User", on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    published_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "tag_management_publication"
        constraints = [
            models.UniqueConstraint(fields=["team", "environment"], name="unique_tag_publication_team_env"),
        ]

    def __str__(self) -> str:
        return f"{self.environment} -> v{self.version.version_number} ({self.team_id})"
