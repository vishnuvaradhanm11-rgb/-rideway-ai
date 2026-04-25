from http import HTTPStatus
from typing import Any
from urllib.parse import quote

import httpx

from ... import errors
from ...client import AuthenticatedClient, Client
from ...models.driver_out import DriverOut
from ...models.http_validation_error import HTTPValidationError
from ...types import Response


def _get_kwargs(
    driver_id: int,
) -> dict[str, Any]:

    _kwargs: dict[str, Any] = {
        "method": "get",
        "url": "/drivers/{driver_id}".format(
            driver_id=quote(str(driver_id), safe=""),
        ),
    }

    return _kwargs


def _parse_response(
    *, client: AuthenticatedClient | Client, response: httpx.Response
) -> DriverOut | HTTPValidationError | None:
    if response.status_code == 200:
        response_200 = DriverOut.from_dict(response.json())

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
) -> Response[DriverOut | HTTPValidationError]:
    return Response(
        status_code=HTTPStatus(response.status_code),
        content=response.content,
        headers=response.headers,
        parsed=_parse_response(client=client, response=response),
    )


def sync_detailed(
    driver_id: int,
    *,
    client: AuthenticatedClient | Client,
) -> Response[DriverOut | HTTPValidationError]:
    """Get Driver

     Get a single driver by ID.

    Args:
        driver_id (int):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[DriverOut | HTTPValidationError]
    """

    kwargs = _get_kwargs(
        driver_id=driver_id,
    )

    response = client.get_httpx_client().request(
        **kwargs,
    )

    return _build_response(client=client, response=response)


def sync(
    driver_id: int,
    *,
    client: AuthenticatedClient | Client,
) -> DriverOut | HTTPValidationError | None:
    """Get Driver

     Get a single driver by ID.

    Args:
        driver_id (int):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        DriverOut | HTTPValidationError
    """

    return sync_detailed(
        driver_id=driver_id,
        client=client,
    ).parsed


async def asyncio_detailed(
    driver_id: int,
    *,
    client: AuthenticatedClient | Client,
) -> Response[DriverOut | HTTPValidationError]:
    """Get Driver

     Get a single driver by ID.

    Args:
        driver_id (int):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[DriverOut | HTTPValidationError]
    """

    kwargs = _get_kwargs(
        driver_id=driver_id,
    )

    response = await client.get_async_httpx_client().request(**kwargs)

    return _build_response(client=client, response=response)


async def asyncio(
    driver_id: int,
    *,
    client: AuthenticatedClient | Client,
) -> DriverOut | HTTPValidationError | None:
    """Get Driver

     Get a single driver by ID.

    Args:
        driver_id (int):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        DriverOut | HTTPValidationError
    """

    return (
        await asyncio_detailed(
            driver_id=driver_id,
            client=client,
        )
    ).parsed
