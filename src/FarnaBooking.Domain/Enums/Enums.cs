namespace FarnaBooking.Domain.Enums;

public enum Role
{
    Admin,
    Consultant,
    Doctor
}

public enum AppointmentStatus
{
    Active,
    Cancelled,
    Completed
}

public enum CreatedBy
{
    Client,
    Consultant,
    Admin
}

public enum Gender
{
    Male,
    Female
}

public enum SlotStatus
{
    Free,
    Booked,
    Blocked
}
