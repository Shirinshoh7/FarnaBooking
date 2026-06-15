using FarnaBooking.Application.Appointments.Dtos;
using FarnaBooking.Application.Appointments.Services;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FarnaBooking.Api.Controllers;

[ApiController]
[Route("api/v1/appointments")]
[Authorize(Roles = "Admin,Consultant")]
public class AppointmentsController : ControllerBase
{
    private readonly IAppointmentService _appointments;
    private readonly ICurrentUser _currentUser;

    public AppointmentsController(IAppointmentService appointments, ICurrentUser currentUser)
    {
        _appointments = appointments;
        _currentUser = currentUser;
    }

    [HttpGet]
    public Task<List<AppointmentResponse>> List([FromQuery] AppointmentListFilter filter, CancellationToken ct)
        => _appointments.ListAsync(filter, ct);

    [HttpGet("{id:int}")]
    public async Task<AppointmentResponse> Get(int id, CancellationToken ct)
    {
        var a = await _appointments.GetByIdAsync(id, ct)
            ?? throw new NotFoundException("Appointment not found");
        return a;
    }

    /// <summary>Ручная запись клиента консультантом или админом по звонку.</summary>
    [HttpPost]
    public async Task<ActionResult<AppointmentResponse>> Create(
        [FromBody] CreateAppointmentRequest request, CancellationToken ct)
    {
        var createdBy = _currentUser.Role == Role.Admin ? CreatedBy.Admin : CreatedBy.Consultant;
        var result = await _appointments.CreateAsync(request, createdBy, ct);
        return CreatedAtAction(nameof(Get), new { id = result.Id }, result);
    }

    [HttpPost("{id:int}/cancel")]
    public Task<AppointmentResponse> Cancel(int id, [FromBody] CancelRequest? body, CancellationToken ct)
        => _appointments.CancelAsync(id, body?.Reason, ct);

    [HttpPost("{id:int}/reschedule")]
    public Task<AppointmentResponse> Reschedule(int id, [FromBody] RescheduleRequest request, CancellationToken ct)
        => _appointments.RescheduleAsync(id, request, ct);

    [HttpPost("{id:int}/complete")]
    public Task<AppointmentResponse> Complete(int id, CancellationToken ct)
        => _appointments.CompleteAsync(id, ct);
}
