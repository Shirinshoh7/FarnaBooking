using FarnaBooking.Application.Auth.Dtos;
using FarnaBooking.Application.Auth.Services;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FarnaBooking.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _auth;
    private readonly ICurrentUser _currentUser;

    public AuthController(IAuthService auth, ICurrentUser currentUser)
    {
        _auth = auth;
        _currentUser = currentUser;
    }

    [HttpPost("login")]
    public async Task<LoginResponse> Login([FromBody] LoginRequest request, CancellationToken ct)
        => await _auth.LoginAsync(request, ct);

    [HttpPost("refresh")]
    public async Task<RefreshResponse> Refresh([FromBody] RefreshRequest request, CancellationToken ct)
        => await _auth.RefreshAsync(request, ct);

    [HttpGet("me")]
    [Authorize]
    public async Task<MeResponse> Me(CancellationToken ct)
    {
        var userId = _currentUser.UserId ?? throw new UnauthorizedException();
        return await _auth.GetMeAsync(userId, ct);
    }
}
