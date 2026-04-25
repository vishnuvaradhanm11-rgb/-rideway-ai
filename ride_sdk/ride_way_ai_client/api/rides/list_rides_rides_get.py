from http import HTTPStatus
from typing import Any

import httpx

from ... import errors
from ...client import AuthenticatedClient, Client
from ...models.http_validation_error import HTTPValidationError
from ...models.ride_out import RideOut
from ...types import UNSET, Response, Unset


def _get_kwargs(
    *,
    pickup: None | str | Unset = UNSET,
    dropoff: None | str | Unset = UNSET,
    min_seats: int | None | Unset = UNSET,
) -> dict[str, Any]:

    params: dict[str, Any] = {}

    json_pickup: None | str | Unset
    if isinstance(pickup, Unset):
        json_pickup = UNSET
    else:
        json_pickup = pickup
    params["pickup"] = json_pickup

    json_dropoff: None | str | Unset
    if isinstance(dropoff, Unset):
        json_dropoff = UNSET
    else:
        json_dropoff = dropoff
    params["dropoff"] = json_dropoff

    json_min_seats: int | None | Unset
    if isinstance(min_seats, Unset):
        json_min_seats = UNSET
    else:
        json_min_seats = min_seats
    params["min_seats"] = json_min_seats

    params = {k: v for k, v in params.items() if v is not UNSET and v is not None}

    _kwargs: dict[str, Any] = {
        "method": "get",
        "url": "/rides/",
        "params": params,
    }

    return _kwargs


def _parse_response(
    *, client: AuthenticatedClient | Client, response: httpx.Response
) -> HTTPValidationError | list[RideOut] | None:
    if response.status_code == 200:
        response_200 = []
        _response_200 = response.json()
        for response_200_item_data in _response_200:
            response_200_item = RideOut.from_dict(response_200_item_data)

            response_200.append(response_200_item)

        return response_200

    if response.status_code == 422:
        response_422 = HTTPValidationError.from_dict(response.json())

        return response_422

    if client.raise_on_unexpected_status:
        raise errors.UnexpectedStatus(response.status_code, response.content)
    else:
        return None


def _build_response(
    *, client: AuthenticatedClient | Client, response: httpx.Response
) -> Response[HTTPValidationError | list[RideOut]]:
    return Response(
        status_code=HTTPStatus(response.status_code),
        content=response.content,
        headers=response.headers,
        parsed=_parse_response(client=client, response=response),
    )


def sync_detailed(
    *,
    client: AuthenticatedClient | Client,
    pickup: None | str | Unset = UNSET,
    dropoff: None | str | Unset = UNSET,
    min_seats: int | None | Unset = UNSET,
) -> Response[HTTPValidationError | list[RideOut]]:
    """List Rides

     List all rides with optional filters.

    Query params:
    - pickup: Filter by pickup location (case-insensitive substring match)
    - dropoff: Filter by dropoff location (case-insensitive substring match)
    - min_seats: Minimum available seats

    Args:
        pickup (None | str | Unset):
        dropoff (None | str | Unset):
        min_seats (int | None | Unset):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[HTTPValidationError | list[RideOut]]
    """

    kwargs = _get_kwargs(
        pickup=pickup,
        dropoff=dropoff,
        min_seats=min_seats,
    )

    response = client.get_httpx_client().request(
        **kwargs,
    )

    return _build_response(client=client, response=response)


def sync(
    *,
    client: AuthenticatedClient | Client,
    pickup: None | str | Unset = UNSET,
    dropoff: None | str | Unset = UNSET,
    min_seats: int | None | Unset = UNSET,
) -> HTTPValidationError | list[RideOut] | None:
    """List Rides

     List all rides with optional filters.

    Query params:
    - pickup: Filter by pickup location (case-insensitive substring match)
    - dropoff: Filter by dropoff location (case-insensitive substring match)
    - min_seats: Minimum available seats

    Args:
        pickup (None | str | Unset):
        dropoff (None | str | Unset):
        min_seats (int | None | Unset):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        HTTPValidationError | list[RideOut]
    """

    return sync_detailed(
        client=client,
        pickup=pickup,
        dropoff=dropoff,
        min_seats=min_seats,
    ).parsed


async def asyncio_detailed(
    *,
    client: AuthenticatedClient | Client,
    pickup: None | str | Unset = UNSET,
    dropoff: None | str | Unset = UNSET,
    min_seats: int | None | Unset = UNSET,
) -> Response[HTTPValidationError | list[RideOut]]:
    """List Rides

     List all rides with optional filters.

    Query params:
    - pickup: Filter by pickup location (case-insensitive substring match)
    - dropoff: Filter by dropoff location (case-insensitive substring match)
    - min_seats: Minimum available seats

    Args:
        pickup (None | str | Unset):
        dropoff (None | str | Unset):
        min_seats (int | None | Unset):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[HTTPValidationError | list[RideOut]]
    """

    kwargs = _get_kwargs(
        pickup=pickup,
        dropoff=dropoff,
        min_seats=min_seats,
    )

    response = await client.get_async_httpx_client().request(**kwargs)

    return _build_response(client=client, response=response)


async def asyncio(
    *,
    client: AuthenticatedClient | Client,
    pickup: None | str | Unset = UNSET,
    dropoff: None | str | Unset = UNSET,
    min_seats: int | None | Unset = UNSET,
) -> HTTPValidationError | list[RideOut] | None:
    """List Rides

     List all rides with optional filters.

    Query params:
    - pickup: Filter by pickup location (case-insensitive substring match)
    - dropoff: Filter by dropoff location (case-insensitive substring match)
    - min_seats: Minimum available seats

    Args:
        pickup (None | str | Unset):
        dropoff (None | str | Unset):
        min_seats (int | None | Unset):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        HTTPValidationError | list[RideOut]
    """

    return (
        await asyncio_detailed(
            client=client,
            pickup=pickup,
            dropoff=dropoff,
            min_seats=min_seats,
        )
    ).parsed
