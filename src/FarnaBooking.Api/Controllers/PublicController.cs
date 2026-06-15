using FarnaBooking.Application.Appointments.Dtos;
using FarnaBooking.Application.Appointments.Services;
using FarnaBooking.Application.Catalog.Dtos;
using FarnaBooking.Application.Catalog.Services;
using FarnaBooking.Application.Doctors.Dtos;
using FarnaBooking.Application.Doctors.Services;
using FarnaBooking.Application.Problems.Dtos;
using FarnaBooking.Application.Problems.Services;
using FarnaBooking.Application.Slots.Dtos;
using FarnaBooking.Application.Slots.Services;
using FarnaBooking.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace FarnaBooking.Api.Controllers;

/// <summary>
/// Публичные эндпоинты, доступные без авторизации (для виджета записи на сайте клиники).
/// </summary>
[ApiController]
[Route("api/v1/public")]
public class PublicController : ControllerBase
{
    private readonly IDoctorService _doctors;
    private readonly ICatalogService _catalog;
    private readonly ISlotService _slots;
    private readonly IAppointmentService _appointments;
    private readonly IProblemService _problems;

    public PublicController(
        IDoctorService doctors,
        ICatalogService catalog,
        ISlotService slots,
        IAppointmentService appointments,
        IProblemService problems)
    {
        _doctors = doctors;
        _catalog = catalog;
        _slots = slots;
        _appointments = appointments;
        _problems = problems;
    }

    [HttpGet("doctors")]
    public Task<List<DoctorListItem>> GetDoctors(CancellationToken ct)
        => _doctors.GetActiveDoctorsAsync(ct);

    [HttpGet("doctors/{id:int}/slots")]
    public async Task<FreeSlotsResponse> GetFreeSlots(int id, [FromQuery] string date, CancellationToken ct)
    {
        var slots = await _slots.GetFreeSlotsAsync(id, date, ct);
        return new FreeSlotsResponse(date, slots);
    }

    [HttpGet("categories")]
    public Task<List<CategoryDto>> GetCategories([FromQuery] string? type, CancellationToken ct)
        => _catalog.GetActiveCategoriesAsync(type, ct);

    [HttpGet("services")]
    public Task<List<ServiceListItem>> GetServices([FromQuery] int? categoryId, CancellationToken ct)
        => _catalog.GetActiveServicesAsync(categoryId, ct);

    /// <summary>Список активных проблем/симптомов (для flow записи "по жалобе").</summary>
    [HttpGet("problems")]
    public Task<List<ProblemDto>> GetProblems([FromQuery] int? categoryId, CancellationToken ct)
        => _problems.GetActiveAsync(categoryId, ct);

    [HttpPost("appointments")]
    public async Task<ActionResult<AppointmentResponse>> CreateAppointment(
        [FromBody] CreateAppointmentRequest request, CancellationToken ct)
    {
        var result = await _appointments.CreateAsync(request, CreatedBy.Client, ct);
        return CreatedAtAction(nameof(CreateAppointment), new { id = result.Id }, result);
    }
}
