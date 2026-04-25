from enum import Enum


class VehicleType(str, Enum):
    AUTO = "Auto"
    BIKE = "Bike"
    HATCHBACK = "Hatchback"
    SEDAN = "Sedan"
    SUV = "SUV"

    def __str__(self) -> str:
        return str(self.value)
