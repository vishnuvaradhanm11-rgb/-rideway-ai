from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..models.vehicle_type import VehicleType

T = TypeVar("T", bound="DriverCreate")


@_attrs_define
class DriverCreate:
    """
    Attributes:
        name (str):
        phone (str):
        vehicle_type (VehicleType):
    """

    name: str
    phone: str
    vehicle_type: VehicleType
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        name = self.name

        phone = self.phone

        vehicle_type = self.vehicle_type.value

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "name": name,
                "phone": phone,
                "vehicle_type": vehicle_type,
            }
        )

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        name = d.pop("name")

        phone = d.pop("phone")

        vehicle_type = VehicleType(d.pop("vehicle_type"))

        driver_create = cls(
            name=name,
            phone=phone,
            vehicle_type=vehicle_type,
        )

        driver_create.additional_properties = d
        return driver_create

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
