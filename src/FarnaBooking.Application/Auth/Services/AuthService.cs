using FarnaBooking.Application.Auth.Dtos;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Application.Auth.Services;

public interface IAuthService
{
    Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<RefreshResponse> RefreshAsync(RefreshRequest request, CancellationToken ct = default);
    Task<MeResponse> GetMeAsync(int userId, CancellationToken ct = default);
}

public class AuthService : IAuthService
{
    private readonly IAppDbContext _db;
    private readonly IPasswordHasher _hasher;
    private readonly IJwtTokenService _jwt;

    public AuthService(IAppDbContext db, IPasswordHasher hasher, IJwtTokenService jwt)
    {
        _db = db;
        _hasher = hasher;
        _jwt = jwt;
    }

    public async Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Login == request.Login, ct)
            ?? throw new UnauthorizedException("Invalid credentials");

        if (!_hasher.Verify(request.Password, user.PasswordHash))
            throw new UnauthorizedException("Invalid credentials");

        var refreshLifetime = request.Remember ? TimeSpan.FromDays(90) : TimeSpan.FromHours(8);

        return new LoginResponse(
            AccessToken: _jwt.GenerateAccessToken(user.Id, user.Role, user.DoctorId),
            RefreshToken: _jwt.GenerateRefreshToken(user.Id, user.Role, user.DoctorId, refreshLifetime),
            User: new UserDto(user.Id, user.Role, user.FullName, user.DoctorId)
        );
    }

    public Task<RefreshResponse> RefreshAsync(RefreshRequest request, CancellationToken ct = default)
    {
        var payload = _jwt.ValidateRefreshToken(request.RefreshToken)
            ?? throw new UnauthorizedException("Invalid refresh token");

        var access = _jwt.GenerateAccessToken(payload.UserId, payload.Role, payload.DoctorId);
        var refresh = _jwt.GenerateRefreshToken(payload.UserId, payload.Role, payload.DoctorId, TimeSpan.FromHours(8));

        return Task.FromResult(new RefreshResponse(access, refresh));
    }

    public async Task<MeResponse> GetMeAsync(int userId, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct)
            ?? throw new UnauthorizedException();

        return new MeResponse(user.Id, user.Role, user.FullName, user.Phone, user.DoctorId);
    }
}
