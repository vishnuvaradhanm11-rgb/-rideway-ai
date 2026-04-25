from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, cast

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..types import UNSET, Unset

T = TypeVar("T", bound="BookingOut")


@_attrs_define
class BookingOut:
    """
    Attributes:
        id (int):
        ride_id (int):
        user_name (str):
        pickup (None | str | Unset):
        dropoff (None | str | Unset):
        booked_at (None | str | Unset):
        payment_status (None | str | Unset):
        payment_amount (float | None | Unset):
        payment_id (int | None | Unset):
        ride_status (None | str | Unset):  Default: 'booked'.
        ride_started_at (None | str | Unset):
        ride_completed_at (None | str | Unset):
        driver_name (None | str | Unset):
        review_exists (bool | None | Unset):  Default: False.
        review_rating (float | None | Unset):
        review_comment (None | str | Unset):
    """

    id: int
    ride_id: int
    user_name: str
    pickup: None | str | Unset = UNSET
    dropoff: None | str | Unset = UNSET
    booked_at: None | str | Unset = UNSET
    payment_status: None | str | Unset = UNSET
    payment_amount: float | None | Unset = UNSET
    payment_id: int | None | Unset = UNSET
    ride_status: None | str | Unset = "booked"
    ride_started_at: None | str | Unset = UNSET
    ride_completed_at: None | str | Unset = UNSET
    driver_name: None | str | Unset = UNSET
    review_exists: bool | None | Unset = False
    review_rating: float | None | Unset = UNSET
    review_comment: None | str | Unset = UNSET
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        id = self.id

        ride_id = self.ride_id

        user_name = self.user_name

        pickup: None | str | Unset
        if isinstance(self.pickup, Unset):
            pickup = UNSET
        else:
            pickup = self.pickup

        dropoff: None | str | Unset
        if isinstance(self.dropoff, Unset):
            dropoff = UNSET
        else:
            dropoff = self.dropoff

        booked_at: None | str | Unset
        if isinstance(self.booked_at, Unset):
            booked_at = UNSET
        else:
            booked_at = self.booked_at

        payment_status: None | str | Unset
        if isinstance(self.payment_status, Unset):
            payment_status = UNSET
        else:
            payment_status = self.payment_status

        payment_amount: float | None | Unset
        if isinstance(self.payment_amount, Unset):
            payment_amount = UNSET
        else:
            payment_amount = self.payment_amount

        payment_id: int | None | Unset
        if isinstance(self.payment_id, Unset):
            payment_id = UNSET
        else:
            payment_id = self.payment_id

        ride_status: None | str | Unset
        if isinstance(self.ride_status, Unset):
            ride_status = UNSET
        else:
            ride_status = self.ride_status

        ride_started_at: None | str | Unset
        if isinstance(self.ride_started_at, Unset):
            ride_started_at = UNSET
        else:
            ride_started_at = self.ride_started_at

        ride_completed_at: None | str | Unset
        if isinstance(self.ride_completed_at, Unset):
            ride_completed_at = UNSET
        else:
            ride_completed_at = self.ride_completed_at

        driver_name: None | str | Unset
        if isinstance(self.driver_name, Unset):
            driver_name = UNSET
        else:
            driver_name = self.driver_name

        review_exists: bool | None | Unset
        if isinstance(self.review_exists, Unset):
            review_exists = UNSET
        else:
            review_exists = self.review_exists

        review_rating: float | None | Unset
        if isinstance(self.review_rating, Unset):
            review_rating = UNSET
        else:
            review_rating = self.review_rating

        review_comment: None | str | Unset
        if isinstance(self.review_comment, Unset):
            review_comment = UNSET
        else:
            review_comment = self.review_comment

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "id": id,
                "ride_id": ride_id,
                "user_name": user_name,
            }
        )
        if pickup is not UNSET:
            field_dict["pickup"] = pickup
        if dropoff is not UNSET:
            field_dict["dropoff"] = dropoff
        if booked_at is not UNSET:
            field_dict["booked_at"] = booked_at
        if payment_status is not UNSET:
            field_dict["payment_status"] = payment_status
        if payment_amount is not UNSET:
            field_dict["payment_amount"] = payment_amount
        if payment_id is not UNSET:
            field_dict["payment_id"] = payment_id
        if ride_status is not UNSET:
            field_dict["ride_status"] = ride_status
        if ride_started_at is not UNSET:
            field_dict["ride_started_at"] = ride_started_at
        if ride_completed_at is not UNSET:
            field_dict["ride_completed_at"] = ride_completed_at
        if driver_name is not UNSET:
            field_dict["driver_name"] = driver_name
        if review_exists is not UNSET:
            field_dict["review_exists"] = review_exists
        if review_rating is not UNSET:
            field_dict["review_rating"] = review_rating
        if review_comment is not UNSET:
            field_dict["review_comment"] = review_comment

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        id = d.pop("id")

        ride_id = d.pop("ride_id")

        user_name = d.pop("user_name")

        def _parse_pickup(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        pickup = _parse_pickup(d.pop("pickup", UNSET))

        def _parse_dropoff(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        dropoff = _parse_dropoff(d.pop("dropoff", UNSET))

        def _parse_booked_at(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        booked_at = _parse_booked_at(d.pop("booked_at", UNSET))

        def _parse_payment_status(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        payment_status = _parse_payment_status(d.pop("payment_status", UNSET))

        def _parse_payment_amount(data: object) -> float | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(float | None | Unset, data)

        payment_amount = _parse_payment_amount(d.pop("payment_amount", UNSET))

        def _parse_payment_id(data: object) -> int | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(int | None | Unset, data)

        payment_id = _parse_payment_id(d.pop("payment_id", UNSET))

        def _parse_ride_status(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        ride_status = _parse_ride_status(d.pop("ride_status", UNSET))

        def _parse_ride_started_at(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        ride_started_at = _parse_ride_started_at(d.pop("ride_started_at", UNSET))

        def _parse_ride_completed_at(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        ride_completed_at = _parse_ride_completed_at(d.pop("ride_completed_at", UNSET))

        def _parse_driver_name(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        driver_name = _parse_driver_name(d.pop("driver_name", UNSET))

        def _parse_review_exists(data: object) -> bool | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(bool | None | Unset, data)

        review_exists = _parse_review_exists(d.pop("review_exists", UNSET))

        def _parse_review_rating(data: object) -> float | None | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(float | None | Unset, data)

        review_rating = _parse_review_rating(d.pop("review_rating", UNSET))

        def _parse_review_comment(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        review_comment = _parse_review_comment(d.pop("review_comment", UNSET))

        booking_out = cls(
            id=id,
            ride_id=ride_id,
            user_name=user_name,
            pickup=pickup,
            dropoff=dropoff,
            booked_at=booked_at,
            payment_status=payment_status,
            payment_amount=payment_amount,
            payment_id=payment_id,
            ride_status=ride_status,
            ride_started_at=ride_started_at,
            ride_completed_at=ride_completed_at,
            driver_name=driver_name,
            review_exists=review_exists,
            review_rating=review_rating,
            review_comment=review_comment,
        )

        booking_out.additional_properties = d
        return booking_out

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
