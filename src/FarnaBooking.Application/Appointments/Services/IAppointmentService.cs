using FarnaBooking.Application.Appointments.Dtos;
using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Application.Appointments.Services;

public interface IAppointmentService
{
    Task<AppointmentResponse> CreateAsync(CreateAppointmentRequest request, CreatedBy createdBy, CancellationToken ct = default);
    Task<AppointmentResponse> CancelAsync(int id, string? reason, CancellationToken ct = default);
    Task<AppointmentResponse> RescheduleAsync(int id, RescheduleRequest request, CancellationToken ct = default);
    Task<AppointmentResponse> CompleteAsync(int id, CancellationToken ct = default);
    Task<AppointmentResponse?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<List<AppointmentResponse>> ListAsync(AppointmentListFilter filter, CancellationToken ct = default);
}
