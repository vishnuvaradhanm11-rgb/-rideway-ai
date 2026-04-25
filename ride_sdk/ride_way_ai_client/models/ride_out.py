from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, cast

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..types import UNSET, Unset

T = TypeVar("T", bound="RideOut")


@_attrs_define
class RideOut:
    """
    Attributes:
        id (int):
        driver_name (str):
        pickup (str):
        dropoff (str):
        total_seats (int):
        available_seats (int):
        departure_time (str):
        pickup_lat (float | None | Unset):
        pickup_lng (float | None | Unset):
        dropoff_lat (float | None | Unset):
        dropoff_lng (float | None | Unset):
        fare_estimate (float | None | Unset):
        vehicle_type (None | str | Unset):  Default: 'Car'.
        status (None | str | Unset):  Default: 'active'.
        created_at (None | str | Unset):
        avg_rating (float | None | Unset):
        review_count (int | None | Unset):  Default: 0.
    """

    id: int
    driver_name: str
    pickup: str
    dropoff: str
    total_seats: int
    available_seats: int
    departure_time: str
    pickup_lat: float | None | Unset = UNSET
    pickup_lng: float | None | Unset = UNSET
    dropoff_lat: float | None | Unset = UNSET
    dropoff_lng: float | None | Unset = UNSET
    fare_estimate: float | None | Unset = UNSET
    vehicle_type: None | str | Unset = "Car"
    status: None | str | Unset = "active"
    created_at: None | str | Unset = UNSET
    avg_rating: float | None | Unset = UNSET
    review_count: int | None | Unset = 0
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        id = self.id

        driver_name = self.driver_name

        pickup = self.pickup

        dropoff = self.dropoff

        total_seats = self.total_seats

        available_seats = self.available_seats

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

        vehicle_type: None | str | Unset
        if isinstance(self.vehicle_type, Unset):
            vehicle_type = UNSET
        else:
            vehicle_type = self.vehicle_type

        status: None | str | Unset
        if isinstance(self.status, Unset):
            status = UNSET
        else:
            status = self.status

        created_at: None | str | Unset
        if isinstance(self.created_at, Unset):
            created_at = UNSET
        else:
            created_at = self.created_at

        avg_rating: float | None | Unset
        if isinstance(self.avg_rating, Unset):
            avg_rating = UNSET
        else:
            avg_rating = self.avg_rating

        review_count: int | None | Unset
        if isinstance(self.review_count, Unset):
            review_count = UNSET
        else:
            review_count = self.review_count

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "id": id,
                "driver_name": driver_name,
                "pickup": pickup,
                "dropoff": dropoff,
                "total_seats": total_seats,
                "available_seats": available_seats,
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
        if status is not UNSET:
            field_dict["status"] = status
        if created_at is not UNSET:
            field_dict["created_at"] = created_at
        if avg_rating is not UNSET:
            field_dict["avg_rating"] = avg_rating
        if review_count is not UNSET:
            field_dict["review_count"] = review_count

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        id = d.pop("id")

        driver_name = d.pop("driver_name")

        pickup = d.pop("pickup")

        dropoff = d.pop("dropoff")

        total_seats = d.pop("total_seats")

        available_seats = d.pop("available_seats")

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

        def _parse_vehicle_type(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        vehicle_type = _parse_vehicle_type(d.pop("vehicle_type", UNSET))

        def _parse_status(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        status = _parse_status(d.pop("status", UNSET))

        def _parse_created_at(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        created_at = _parse_created_at(d.pop("created_at", UNSET))

        def _parse_avg_rating(data: object) -> float | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(float | None | Unset, data)

        avg_rating = _parse_avg_rating(d.pop("avg_rating", UNSET))

        def _parse_review_count(data: object) -> int | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(int | None | Unset, data)

        review_count = _parse_review_count(d.pop("review_count", UNSET))

        ride_out = cls(
            id=id,
            driver_name=driver_name,
            pickup=pickup,
            dropoff=dropoff,
            total_seats=total_seats,
            available_seats=available_seats,
            departure_time=departure_time,
            pickup_lat=pickup_lat,
            pickup_lng=pickup_lng,
            dropoff_lat=dropoff_lat,
            dropoff_lng=dropoff_lng,
            fare_estimate=fare_estimate,
            vehicle_type=vehicle_type,
            status=status,
            created_at=created_at,
            avg_rating=avg_rating,
            review_count=review_count,
        )

        ride_out.additional_properties = d
        return ride_out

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
