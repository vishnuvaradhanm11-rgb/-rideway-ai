from enum import Enum


class UserRegisterRole(str, Enum):
    ADMIN = "admin"
    DRIVER = "driver"
    PASSENGER = "passenger"

    def __str__(self) -> str:
        return str(self.value)
