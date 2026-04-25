from http import HTTPStatus
from typing import Any
from urllib.parse import quote

import httpx

from ... import errors
from ...client import AuthenticatedClient, Client
from ...models.http_validation_error import HTTPValidationError
from ...types import UNSET, Response


def _get_kwargs(
    ride_id: int,
    *,
    lat: float,
    lng: float,
) -> dict[str, Any]:

    params: dict[str, Any] = {}

    params["lat"] = lat

    params["lng"] = lng

    params = {k: v for k, v in params.items() if v is not UNSET and v is not None}

    _kwargs: dict[str, Any] = {
        "method": "patch",
        "url": "/rides/{ride_id}/location".format(
            ride_id=quote(str(ride_id), safe=""),
        ),
        "params": params,
    }

    return _kwargs


def _parse_response(
    *, client: AuthenticatedClient | Client, response: httpx.Response
) -> Any | HTTPValidationError | None:
    if response.status_code == 200:
        response_200 = response.json()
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
) -> Response[Any | HTTPValidationError]:
    return Response(
        status_code=HTTPStatus(response.status_code),
        content=response.content,
        headers=response.headers,
        parsed=_parse_response(client=client, response=response),
    )


def sync_detailed(
    ride_id: int,
    *,
    client: AuthenticatedClient | Client,
    lat: float,
    lng: float,
) -> Response[Any | HTTPValidationError]:
    """Update Ride Location

     Update driver's location for live tracking.

    Args:
        ride_id (int):
        lat (float):
        lng (float):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[Any | HTTPValidationError]
    """

    kwargs = _get_kwargs(
        ride_id=ride_id,
        lat=lat,
        lng=lng,
    )

    response = client.get_httpx_client().request(
        **kwargs,
    )

    return _build_response(client=client, response=response)


def sync(
    ride_id: int,
    *,
    client: AuthenticatedClient | Client,
    lat: float,
    lng: float,
) -> Any | HTTPValidationError | None:
    """Update Ride Location

     Update driver's location for live tracking.

    Args:
        ride_id (int):
        lat (float):
        lng (float):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Any | HTTPValidationError
    """

    return sync_detailed(
        ride_id=ride_id,
        client=client,
        lat=lat,
        lng=lng,
    ).parsed


async def asyncio_detailed(
    ride_id: int,
    *,
    client: AuthenticatedClient | Client,
    lat: float,
    lng: float,
) -> Response[Any | HTTPValidationError]:
    """Update Ride Location

     Update driver's location for live tracking.

    Args:
        ride_id (int):
        lat (float):
        lng (float):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[Any | HTTPValidationError]
    """

    kwargs = _get_kwargs(
        ride_id=ride_id,
        lat=lat,
        lng=lng,
    )

    response = await client.get_async_httpx_client().request(**kwargs)

    return _build_response(client=client, response=response)


async def asyncio(
    ride_id: int,
    *,
    client: AuthenticatedClient | Client,
    lat: float,
    lng: float,
) -> Any | HTTPValidationError | None:
    """Update Ride Location

     Update driver's location for live tracking.

    Args:
        ride_id (int):
        lat (float):
        lng (float):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Any | HTTPValidationError
    """

    return (
        await asyncio_detailed(
            ride_id=ride_id,
            client=client,
            lat=lat,
            lng=lng,
        )
    ).parsed
