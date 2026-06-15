using FarnaBooking.Application.Users.Dtos;
using FarnaBooking.Application.Users.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FarnaBooking.Api.Controllers;

/// <summary>
/// Управление сотрудниками клиники (консультанты, врачи).
/// </summary>
[ApiController]
[Route("api/v1/admin/users")]
[Authorize(Roles = "Admin")]
public class UsersController : ControllerBase
{
    private readonly IUserService _users;

    public UsersController(IUserService users) => _users = users;

    [HttpGet]
    public Task<List<StaffUserDto>> GetAll(CancellationToken ct) => _users.GetStaffAsync(ct);

    [HttpPost]
    public async Task<ActionResult<CreateStaffResponse>> Create(
        [FromBody] CreateStaffRequest request, CancellationToken ct)
    {
        var result = await _users.CreateStaffAsync(request, ct);
        return CreatedAtAction(nameof(GetAll), new { id = result.Id }, result);
    }

    [HttpPut("{id:int}")]
    public Task<StaffUserDto> Update(int id, [FromBody] UpdateStaffRequest request, CancellationToken ct)
        => _users.UpdateStaffAsync(id, request, ct);

    [HttpDelete("{id:int}")]
    public async Task<object> Delete(int id, CancellationToken ct)
    {
        await _users.DeleteStaffAsync(id, ct);
        return new { deleted = true };
    }
}
