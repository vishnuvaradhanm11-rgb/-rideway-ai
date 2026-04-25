from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar

from attrs import define as _attrs_define
from attrs import field as _attrs_field

T = TypeVar("T", bound="UserOut")


@_attrs_define
class UserOut:
    """
    Attributes:
        id (int):
        name (str):
        email (str):
        role (str):
        is_approved (bool):
        driver_verified (bool):
        verification_status (str):
        created_at (str):
    """

    id: int
    name: str
    email: str
    role: str
    is_approved: bool
    driver_verified: bool
    verification_status: str
    created_at: str
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        id = self.id

        name = self.name

        email = self.email

        role = self.role

        is_approved = self.is_approved

        driver_verified = self.driver_verified

        verification_status = self.verification_status

        created_at = self.created_at

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "id": id,
                "name": name,
                "email": email,
                "role": role,
                "is_approved": is_approved,
                "driver_verified": driver_verified,
                "verification_status": verification_status,
                "created_at": created_at,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        id = d.pop("id")

        name = d.pop("name")

        email = d.pop("email")

        role = d.pop("role")

        is_approved = d.pop("is_approved")

        driver_verified = d.pop("driver_verified")

        verification_status = d.pop("verification_status")

        created_at = d.pop("created_at")

        user_out = cls(
            id=id,
            name=name,
            email=email,
            role=role,
            is_approved=is_approved,
            driver_verified=driver_verified,
            verification_status=verification_status,
            created_at=created_at,
        )

        user_out.additional_properties = d
        return user_out

    @property
    def additional_keys(self) -> list[str]:
        return list(self.additional_properties.keys())

    def __getitem__(self, key: str) -> Any:
        return self.additional_properties[key]

    def __setitem__(self, key: str, value: Any) -> None:
        self.additional_properties[key] = value

    def __delitem__(self, key: str) -> None:
        del self.additional_properties[key]

    def __contains__(self, key: str) -> bool:
        return key in self.additional_properties
