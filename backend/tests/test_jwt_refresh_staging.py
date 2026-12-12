import json
from datetime import timedelta

import pytest
from django.test import Client
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from apps.accounts.models import User


@pytest.mark.django_db
def test_jwt_refresh_staging_scenarios():
    client = Client()
    user = User.objects.create_user(
        email="jwt-staging@example.com",
        password="StagingPassword123!",
        first_name="JWT",
        last_name="Tester",
        role="student",
    )

    # 1. Expired access token rejected on protected endpoint
    expired_access = AccessToken.for_user(user)
    expired_access.set_exp(lifetime=timedelta(seconds=-10))
    resp_expired = client.get(
        "/api/v1/auth/whoami/",
        HTTP_AUTHORIZATION=f"Bearer {str(expired_access)}",
    )
    assert resp_expired.status_code == 401

    # 2. Valid refresh token yields new working access token
    valid_refresh = RefreshToken.for_user(user)
    resp_refresh = client.post(
        "/api/v1/auth/refresh/",
        data=json.dumps({"refresh": str(valid_refresh)}),
        content_type="application/json",
    )
    assert resp_refresh.status_code == 200
    new_access = resp_refresh.json()["access"]
    resp_ok = client.get(
        "/api/v1/auth/whoami/",
        HTTP_AUTHORIZATION=f"Bearer {new_access}",
    )
    assert resp_ok.status_code == 200
    assert resp_ok.json()["email"] == "jwt-staging@example.com"

    # 3. Invalid refresh token -> 401
    resp_invalid = client.post(
        "/api/v1/auth/refresh/",
        data=json.dumps({"refresh": "invalid.jwt.token"}),
        content_type="application/json",
    )
    assert resp_invalid.status_code == 401

    # 4. Expired refresh token -> 401
    expired_refresh = RefreshToken.for_user(user)
    expired_refresh.set_exp(lifetime=timedelta(seconds=-10))
    resp_exp_refresh = client.post(
        "/api/v1/auth/refresh/",
        data=json.dumps({"refresh": str(expired_refresh)}),
        content_type="application/json",
    )
    assert resp_exp_refresh.status_code == 401
