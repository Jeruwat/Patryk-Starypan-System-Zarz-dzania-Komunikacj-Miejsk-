from rest_framework.permissions import BasePermission


class HasPermission(BasePermission):
    allowed = []

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.permission in self.allowed
