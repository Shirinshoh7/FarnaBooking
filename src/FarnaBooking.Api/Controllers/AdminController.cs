using FarnaBooking.Application.Catalog.Dtos;
using FarnaBooking.Application.Catalog.Services;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Services;
using FarnaBooking.Application.Doctors.Dtos;
using FarnaBooking.Application.Doctors.Services;
using FarnaBooking.Application.Stats.Services;
using FarnaBooking.Application.Users.Dtos;
using FarnaBooking.Application.Users.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FarnaBooking.Api.Controllers;

[ApiController]
[Route("api/v1/admin")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly IDoctorService _doctors;
    private readonly ICatalogService _catalog;
    private readonly IUserService _users;
    private readonly IStatsService _stats;
    private readonly IConfigService _config;

    public AdminController(
        IDoctorService doctors,
        ICatalogService catalog,
        IUserService users,
        IStatsService stats,
        IConfigService config)
    {
        _doctors = doctors;
        _catalog = catalog;
        _users = users;
        _stats = stats;
        _config = config;
    }

    // ===== Doctors =====

    [HttpGet("doctors")]
    public Task<List<DoctorDetailsDto>> GetDoctors(CancellationToken ct)
        => _doctors.GetAllForAdminAsync(ct);

    [HttpPost("doctors")]
    public async Task<ActionResult<DoctorDetailsDto>> CreateDoctor(
        [FromBody] CreateDoctorRequest request, CancellationToken ct)
    {
        var result = await _doctors.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetDoctors), new { id = result.Id }, result);
    }

    [HttpPut("doctors/{id:int}")]
    public Task<DoctorDetailsDto> UpdateDoctor(
        int id, [FromBody] UpdateDoctorRequest request, CancellationToken ct)
        => _doctors.UpdateAsync(id, request, ct);

    [HttpPost("doctors/{id:int}/photo")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<object> UploadPhoto(int id, IFormFile photo, CancellationToken ct)
    {
        if (photo is null || photo.Length == 0)
            throw new BadRequestException("No file uploaded");

        var allowed = new[] { "image/jpeg", "image/png", "image/webp" };
        if (!allowed.Contains(photo.ContentType))
            throw new BadRequestException("Only JPG, PNG, WEBP allowed");

        using var ms = new MemoryStream();
        await photo.CopyToAsync(ms, ct);
        var url = await _doctors.UploadPhotoAsync(id, ms.ToArray(), photo.FileName, photo.ContentType, ct);
        return new { photoUrl = url };
    }

    [HttpDelete("doctors/{id:int}")]
    public async Task<object> DeleteDoctor(int id, CancellationToken ct)
    {
        await _doctors.SoftDeleteAsync(id, ct);
        return new { deleted = true };
    }

    // ===== Services =====

    [HttpGet("services")]
    public Task<List<ServiceDetailsDto>> GetServices(CancellationToken ct)
        => _catalog.GetAllServicesForAdminAsync(ct);

    [HttpPost("services")]
    public async Task<ActionResult<ServiceDetailsDto>> CreateService(
        [FromBody] CreateServiceRequest request, CancellationToken ct)
    {
        var result = await _catalog.CreateServiceAsync(request, ct);
        return CreatedAtAction(nameof(GetServices), new { id = result.Id }, result);
    }

    [HttpPut("services/{id:int}")]
    public Task<ServiceDetailsDto> UpdateService(
        int id, [FromBody] UpdateServiceRequest request, CancellationToken ct)
        => _catalog.UpdateServiceAsync(id, request, ct);

    [HttpDelete("services/{id:int}")]
    public async Task<object> DeactivateService(int id, CancellationToken ct)
    {
        await _catalog.DeactivateServiceAsync(id, ct);
        return new { deactivated = true };
    }

    // ===== Categories =====

    [HttpGet("categories")]
    public Task<List<CategoryAdminDto>> GetCategories(CancellationToken ct)
        => _catalog.GetAllCategoriesForAdminAsync(ct);

    [HttpPost("categories")]
    public async Task<ActionResult<CategoryAdminDto>> CreateCategory(
        [FromBody] CreateCategoryRequest request, CancellationToken ct)
    {
        var result = await _catalog.CreateCategoryAsync(request, ct);
        return CreatedAtAction(nameof(GetCategories), new { id = result.Id }, result);
    }

    [HttpPut("categories/{id:int}")]
    public Task<CategoryAdminDto> UpdateCategory(
        int id, [FromBody] UpdateCategoryRequest request, CancellationToken ct)
        => _catalog.UpdateCategoryAsync(id, request, ct);

    [HttpDelete("categories/{id:int}")]
    public async Task<IActionResult> DeleteCategory(int id, CancellationToken ct)
    {
        await _catalog.DeleteCategoryAsync(id, ct);
        return NoContent();
    }

    /// <summary>Заменить список услуг в категории.</summary>
    [HttpPut("categories/{id:int}/services")]
    public async Task<IActionResult> SetCategoryServices(
        int id, [FromBody] SetCategoryServicesRequest request, CancellationToken ct)
    {
        await _catalog.SetCategoryServicesAsync(id, request.ServiceIds, ct);
        return NoContent();
    }

    /// <summary>Заменить список проблем в категории.</summary>
    [HttpPut("categories/{id:int}/problems")]
    public async Task<IActionResult> SetCategoryProblems(
        int id, [FromBody] SetCategoryProblemsRequest request, CancellationToken ct)
    {
        await _catalog.SetCategoryProblemsAsync(id, request.ProblemIds, ct);
        return NoContent();
    }

    // ===== Users (Staff) =====

    [HttpGet("users")]
    public Task<List<StaffUserDto>> GetUsers(CancellationToken ct)
        => _users.GetStaffAsync(ct);

    [HttpPost("users")]
    public async Task<ActionResult<CreateStaffResponse>> CreateUser(
        [FromBody] CreateStaffRequest request, CancellationToken ct)
    {
        var result = await _users.CreateStaffAsync(request, ct);
        return CreatedAtAction(nameof(GetUsers), new { id = result.Id }, result);
    }

    [HttpPut("users/{id:int}")]
    public Task<StaffUserDto> UpdateUser(
        int id, [FromBody] UpdateStaffRequest request, CancellationToken ct)
        => _users.UpdateStaffAsync(id, request, ct);

    [HttpDelete("users/{id:int}")]
    public async Task<IActionResult> DeleteUser(int id, CancellationToken ct)
    {
        await _users.DeleteStaffAsync(id, ct);
        return NoContent();
    }

    // ===== Stats =====

    [HttpGet("stats")]
    public Task<StatsResponse> GetStats(CancellationToken ct)
        => _stats.GetDashboardAsync(ct);

    // ===== Config =====

    [HttpGet("config")]
    public async Task<object> GetConfig(CancellationToken ct)
    {
        var slotDuration = await _config.GetSlotDurationAsync(ct);
        return new { slotDurationMinutes = slotDuration };
    }

    [HttpPut("config")]
    public async Task<object> UpdateConfig([FromBody] UpdateConfigRequest request, CancellationToken ct)
    {
        var allowed = new[] { 15, 30, 45, 60 };
        if (!allowed.Contains(request.SlotDurationMinutes))
            throw new BadRequestException("slotDurationMinutes must be one of: 15, 30, 45, 60");

        await _config.SetAsync(ConfigKeys.SlotDurationMinutes, request.SlotDurationMinutes.ToString(), ct);
        return new { slotDurationMinutes = request.SlotDurationMinutes };
    }
}

public record UpdateConfigRequest(int SlotDurationMinutes);
