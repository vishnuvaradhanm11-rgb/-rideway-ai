from http import HTTPStatus
from typing import Any
from urllib.parse import quote

import httpx

from ... import errors
from ...client import AuthenticatedClient, Client
from ...models.http_validation_error import HTTPValidationError
from ...models.reject_driver_request import RejectDriverRequest
from ...types import UNSET, Response, Unset


def _get_kwargs(
    driver_id: int,
    *,
    body: None | RejectDriverRequest | Unset = UNSET,
) -> dict[str, Any]:
    headers: dict[str, Any] = {}

    _kwargs: dict[str, Any] = {
        "method": "post",
        "url": "/api/admin/drivers/{driver_id}/reject".format(
            driver_id=quote(str(driver_id), safe=""),
        ),
    }

    if isinstance(body, RejectDriverRequest):
        _kwargs["json"] = body.to_dict()
    else:
        _kwargs["json"] = body

    headers["Content-Type"] = "application/json"

    _kwargs["headers"] = headers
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
    driver_id: int,
    *,
    client: AuthenticatedClient | Client,
    body: None | RejectDriverRequest | Unset = UNSET,
) -> Response[Any | HTTPValidationError]:
    """Reject Driver

     Reject a driver account.

    Sets is_active=False for the driver (soft delete).

    Args:
        driver_id (int):
        body (None | RejectDriverRequest | Unset):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[Any | HTTPValidationError]
    """

    kwargs = _get_kwargs(
        driver_id=driver_id,
        body=body,
    )

    response = client.get_httpx_client().request(
        **kwargs,
    )

    return _build_response(client=client, response=response)


def sync(
    driver_id: int,
    *,
    client: AuthenticatedClient | Client,
    body: None | RejectDriverRequest | Unset = UNSET,
) -> Any | HTTPValidationError | None:
    """Reject Driver

     Reject a driver account.

    Sets is_active=False for the driver (soft delete).

    Args:
        driver_id (int):
        body (None | RejectDriverRequest | Unset):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Any | HTTPValidationError
    """

    return sync_detailed(
        driver_id=driver_id,
        client=client,
        body=body,
    ).parsed


async def asyncio_detailed(
    driver_id: int,
    *,
    client: AuthenticatedClient | Client,
    body: None | RejectDriverRequest | Unset = UNSET,
) -> Response[Any | HTTPValidationError]:
    """Reject Driver

     Reject a driver account.

    Sets is_active=False for the driver (soft delete).

    Args:
        driver_id (int):
        body (None | RejectDriverRequest | Unset):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[Any | HTTPValidationError]
    """

    kwargs = _get_kwargs(
        driver_id=driver_id,
        body=body,
    )

    response = await client.get_async_httpx_client().request(**kwargs)

    return _build_response(client=client, response=response)


async def asyncio(
    driver_id: int,
    *,
    client: AuthenticatedClient | Client,
    body: None | RejectDriverRequest | Unset = UNSET,
) -> Any | HTTPValidationError | None:
    """Reject Driver

     Reject a driver account.

    Sets is_active=False for the driver (soft delete).

    Args:
        driver_id (int):
        body (None | RejectDriverRequest | Unset):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Any | HTTPValidationError
    """

    return (
        await asyncio_detailed(
            driver_id=driver_id,
            client=client,
            body=body,
        )
    ).parsed
