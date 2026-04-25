from __future__ import annotations

from collections.abc import Mapping
from typing import TYPE_CHECKING, Any, TypeVar, cast

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..types import UNSET, Unset

if TYPE_CHECKING:
    from ..models.chat_message import ChatMessage


T = TypeVar("T", bound="ChatRequest")


@_attrs_define
class ChatRequest:
    """
    Attributes:
        message (str):
        history (list[ChatMessage] | Unset):
        session_id (str | Unset):  Default: 'default'.
        system_prompt_prefix (None | str | Unset):
    """

    message: str
    history: list[ChatMessage] | Unset = UNSET
    session_id: str | Unset = "default"
    system_prompt_prefix: None | str | Unset = UNSET
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)

    def to_dict(self) -> dict[str, Any]:
        message = self.message

        history: list[dict[str, Any]] | Unset = UNSET
        if not isinstance(self.history, Unset):
            history = []
            for history_item_data in self.history:
                history_item = history_item_data.to_dict()
                history.append(history_item)

        session_id = self.session_id

        system_prompt_prefix: None | str | Unset
        if isinstance(self.system_prompt_prefix, Unset):
            system_prompt_prefix = UNSET
        else:
            system_prompt_prefix = self.system_prompt_prefix

        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update(
            {
                "message": message,
            }
        )
        if history is not UNSET:
            field_dict["history"] = history
        if session_id is not UNSET:
            field_dict["session_id"] = session_id
        if system_prompt_prefix is not UNSET:
            field_dict["system_prompt_prefix"] = system_prompt_prefix

        return field_dict

    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.chat_message import ChatMessage

        d = dict(src_dict)
        message = d.pop("message")

        _history = d.pop("history", UNSET)
        history: list[ChatMessage] | Unset = UNSET
        if _history is not UNSET:
            history = []
            for history_item_data in _history:
                history_item = ChatMessage.from_dict(history_item_data)

                history.append(history_item)

        session_id = d.pop("session_id", UNSET)

        def _parse_system_prompt_prefix(data: object) -> None | str | Unset:
            if data is None:
                return data
            if isinstance(data, Unset):
                return data
            return cast(None | str | Unset, data)

        system_prompt_prefix = _parse_system_prompt_prefix(d.pop("system_prompt_prefix", UNSET))

        chat_request = cls(
            message=message,
            history=history,
            session_id=session_id,
            system_prompt_prefix=system_prompt_prefix,
        )

        chat_request.additional_properties = d
        return chat_request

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
