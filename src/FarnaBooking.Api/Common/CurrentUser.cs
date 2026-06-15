using System.Security.Claims;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Api.Common;

/// <summary>
/// Достаёт текущего пользователя из JWT-claims через HttpContext.
/// </summary>
public class CurrentUser : ICurrentUser
{
    private readonly IHttpContextAccessor _accessor;

    public CurrentUser(IHttpContextAccessor accessor)
    {
        _accessor = accessor;
    }

    private ClaimsPrincipal? Principal => _accessor.HttpContext?.User;

    public bool IsAuthenticated => Principal?.Identity?.IsAuthenticated ?? false;

    public int? UserId
    {
        get
        {
            var uid = Principal?.FindFirstValue("uid");
            return int.TryParse(uid, out var n) ? n : null;
        }
    }

    public Role? Role
    {
        get
        {
            var role = Principal?.FindFirstValue(ClaimTypes.Role);
            return Enum.TryParse<Role>(role, out var r) ? r : null;
        }
    }

    public int? DoctorId
    {
        get
        {
            var did = Principal?.FindFirstValue("did");
            return int.TryParse(did, out var n) ? n : null;
        }
    }

    public string? FullName => Principal?.FindFirstValue(ClaimTypes.Name);
}
