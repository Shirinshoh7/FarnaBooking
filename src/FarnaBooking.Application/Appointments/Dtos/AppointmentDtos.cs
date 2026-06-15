using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Application.Appointments.Dtos;

public record CreateAppointmentRequest(
    int DoctorId,
    int? ServiceId,
    string ClientName,
    string ClientPhone,
    Gender? ClientGender,
    string SlotDate,   // YYYY-MM-DD
    string SlotTime    // HH:mm
);

public record AppointmentResponse(
    int Id,
    int DoctorId,
    string DoctorName,
    int? ServiceId,
    string? ServiceName,
    string ClientName,
    string ClientPhone,
    Gender? ClientGender,
    string SlotDate,
    string SlotTime,
    AppointmentStatus Status,
    CreatedBy CreatedBy,
    DateTime CreatedAt
);

public record RescheduleRequest(int? DoctorId, string? SlotDate, string? SlotTime);

public record CancelRequest(string? Reason);

public record AppointmentListFilter(
    string? DateFrom = null,
    string? DateTo = null,
    int? DoctorId = null,
    AppointmentStatus? Status = null,
    string? Phone = null
);
