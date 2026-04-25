from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, cast

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..types import UNSET, Unset

T = TypeVar("T", bound="RideCreate")


@_attrs_define
class RideCreate:
    """
    Attributes:
        driver_name (str):
        pickup (str):
        dropoff (str):
        total_seats (int):
        departure_time (str): ISO format datetime string
        pickup_lat (float | None | Unset):
        pickup_lng (float | None | Unset):
        dropoff_lat (float | None | Unset):
        dropoff_lng (float | None | Unset):
        fare_estimate (float | None | Unset):
        vehicle_type (str | Unset):  Default: 'Car'.
    """

    driver_name: str
    pickup: str
    dropoff: str
    total_seats: int
    departure_time: str
    pickup_lat: float | None | Unset = UNSET
    pickup_lng: float | None | Unset = UNSET
    dropoff_lat: float | None | Unset = UNSET
    dropoff_lng: float | None | Unset = UNSET
    fare_estimate: float | None | Unset = UNSET
    vehicle_type: str | Unset = "Car"
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        driver_name = self.driver_name

        pickup = self.pickup

        dropoff = self.dropoff

        total_seats = self.total_seats

        departure_time = self.departure_time

        pickup_lat: float | None | Unset
        if isinstance(self.pickup_lat, Unset):
            pickup_lat = UNSET
        else:
            pickup_lat = self.pickup_lat

        pickup_lng: float | None | Unset
        if isinstance(self.pickup_lng, Unset):
            pickup_lng = UNSET
        else:
            pickup_lng = self.pickup_lng

        dropoff_lat: float | None | Unset
        if isinstance(self.dropoff_lat, Unset):
            dropoff_lat = UNSET
        else:
            dropoff_lat = self.dropoff_lat

        dropoff_lng: float | None | Unset
        if isinstance(self.dropoff_lng, Unset):
            dropoff_lng = UNSET
        else:
            dropoff_lng = self.dropoff_lng

        fare_estimate: float | None | Unset
        if isinstance(self.fare_estimate, Unset):
            fare_estimate = UNSET
        else:
            fare_estimate = self.fare_estimate

        vehicle_type = self.vehicle_type

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "driver_name": driver_name,
                "pickup": pickup,
                "dropoff": dropoff,
                "total_seats": total_seats,
                "departure_time": departure_time,
            }
        )
        if pickup_lat is not UNSET:
            field_dict["pickup_lat"] = pickup_lat
        if pickup_lng is not UNSET:
            field_dict["pickup_lng"] = pickup_lng
        if dropoff_lat is not UNSET:
            field_dict["dropoff_lat"] = dropoff_lat
        if dropoff_lng is not UNSET:
            field_dict["dropoff_lng"] = dropoff_lng
        if fare_estimate is not UNSET:
            field_dict["fare_estimate"] = fare_estimate
        if vehicle_type is not UNSET:
            field_dict["vehicle_type"] = vehicle_type

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        driver_name = d.pop("driver_name")

        pickup = d.pop("pickup")

        dropoff = d.pop("dropoff")

        total_seats = d.pop("total_seats")

        departure_time = d.pop("departure_time")

        def _parse_pickup_lat(data: object) -> float | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(float | None | Unset, data)

        pickup_lat = _parse_pickup_lat(d.pop("pickup_lat", UNSET))

        def _parse_pickup_lng(data: object) -> float | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(float | None | Unset, data)

        pickup_lng = _parse_pickup_lng(d.pop("pickup_lng", UNSET))

        def _parse_dropoff_lat(data: object) -> float | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(float | None | Unset, data)

        dropoff_lat = _parse_dropoff_lat(d.pop("dropoff_lat", UNSET))

        def _parse_dropoff_lng(data: object) -> float | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(float | None | Unset, data)

        dropoff_lng = _parse_dropoff_lng(d.pop("dropoff_lng", UNSET))

        def _parse_fare_estimate(data: object) -> float | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(float | None | Unset, data)

        fare_estimate = _parse_fare_estimate(d.pop("fare_estimate", UNSET))

        vehicle_type = d.pop("vehicle_type", UNSET)

        ride_create = cls(
            driver_name=driver_name,
            pickup=pickup,
            dropoff=dropoff,
            total_seats=total_seats,
            departure_time=departure_time,
            pickup_lat=pickup_lat,
            pickup_lng=pickup_lng,
            dropoff_lat=dropoff_lat,
            dropoff_lng=dropoff_lng,
            fare_estimate=fare_estimate,
            vehicle_type=vehicle_type,
        )

        ride_create.additional_properties = d
        return ride_create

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
