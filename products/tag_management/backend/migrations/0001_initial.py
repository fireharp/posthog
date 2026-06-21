# Generated manually for the initial tag management publishing tables.

import django.db.models.deletion
from django.db import migrations, models

import posthog.models.utils

import products.tag_management.backend.models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ("posthog", "1231_duckgresserverteam"),
    ]

    operations = [
        migrations.CreateModel(
            name="TagWorkspace",
            fields=[
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True, null=True, blank=True)),
                (
                    "id",
                    models.UUIDField(
                        default=posthog.models.utils.uuid7,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("name", models.CharField(default="Default workspace", max_length=200)),
                (
                    "draft_config",
                    models.JSONField(default=products.tag_management.backend.models.default_workspace_config),
                ),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to="posthog.user"
                    ),
                ),
                (
                    "team",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="+", to="posthog.team"),
                ),
            ],
            options={
                "db_table": "tag_management_workspace",
            },
        ),
        migrations.CreateModel(
            name="TagVersion",
            fields=[
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True, null=True, blank=True)),
                (
                    "id",
                    models.UUIDField(
                        default=posthog.models.utils.uuid7,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("version_number", models.PositiveIntegerField()),
                ("name", models.CharField(blank=True, default="", max_length=200)),
                ("description", models.TextField(blank=True, default="")),
                (
                    "source_config",
                    models.JSONField(default=products.tag_management.backend.models.default_workspace_config),
                ),
                (
                    "compiled_config",
                    models.JSONField(default=products.tag_management.backend.models.default_workspace_config),
                ),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to="posthog.user"
                    ),
                ),
                (
                    "team",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="+", to="posthog.team"),
                ),
                (
                    "workspace",
                    models.ForeignKey(
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="+",
                        to="tag_management.tagworkspace",
                    ),
                ),
            ],
            options={
                "db_table": "tag_management_version",
            },
        ),
        migrations.CreateModel(
            name="TagPublication",
            fields=[
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True, null=True, blank=True)),
                (
                    "id",
                    models.UUIDField(
                        default=posthog.models.utils.uuid7,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("environment", models.CharField(choices=[("live", "Live"), ("preview", "Preview")], max_length=64)),
                ("published_at", models.DateTimeField(auto_now=True)),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to="posthog.user"
                    ),
                ),
                (
                    "published_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="+",
                        to="posthog.user",
                    ),
                ),
                (
                    "team",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="+", to="posthog.team"),
                ),
                (
                    "version",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE, related_name="+", to="tag_management.tagversion"
                    ),
                ),
            ],
            options={
                "db_table": "tag_management_publication",
            },
        ),
        migrations.AddConstraint(
            model_name="tagworkspace",
            constraint=models.UniqueConstraint(fields=("team", "name"), name="unique_tag_workspace_team_name"),
        ),
        migrations.AddConstraint(
            model_name="tagversion",
            constraint=models.UniqueConstraint(
                fields=("team", "version_number"), name="unique_tag_version_team_number"
            ),
        ),
        migrations.AddConstraint(
            model_name="tagpublication",
            constraint=models.UniqueConstraint(fields=("team", "environment"), name="unique_tag_publication_team_env"),
        ),
    ]
