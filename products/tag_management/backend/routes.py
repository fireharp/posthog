from posthog.api.routing import RouterRegistry

from products.tag_management.backend.api import TagManagementViewSet


def register_routes(routers: RouterRegistry) -> None:
    routers.projects.register(r"tag_management", TagManagementViewSet, "project_tag_management", ["team_id"])
