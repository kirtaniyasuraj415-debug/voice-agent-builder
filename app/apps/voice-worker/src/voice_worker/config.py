"""Environment-driven settings for the voice worker."""

from __future__ import annotations

import os
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Settings:
    firebase_project_id: str = field(default_factory=lambda: os.environ.get("FIREBASE_PROJECT_ID", ""))
    firebase_client_email: str = field(
        default_factory=lambda: os.environ.get("FIREBASE_CLIENT_EMAIL", "")
    )
    firebase_private_key: str = field(
        default_factory=lambda: (os.environ.get("FIREBASE_PRIVATE_KEY", "") or "").replace(
            "\\n", "\n"
        )
    )
    nvidia_api_key: str = field(default_factory=lambda: os.environ.get("NVIDIA_NIM_API_KEY", ""))
    nvidia_base_url: str = field(
        default_factory=lambda: os.environ.get(
            "NVIDIA_NIM_BASE_URL", "https://integrate.api.nvidia.com"
        )
    )
    nvidia_model: str = field(
        default_factory=lambda: os.environ.get("NVIDIA_NIM_MODEL", "meta/llama-3.3-70b-instruct")
    )
    log_level: str = field(default_factory=lambda: os.environ.get("LOG_LEVEL", "INFO"))

    def missing(self) -> list[str]:
        missing = []
        if not self.firebase_project_id or not self.firebase_client_email or not self.firebase_private_key:
            missing.append("FIREBASE_* service account variables")
        if not self.nvidia_api_key:
            missing.append("NVIDIA_NIM_API_KEY")
        return missing


settings = Settings()
