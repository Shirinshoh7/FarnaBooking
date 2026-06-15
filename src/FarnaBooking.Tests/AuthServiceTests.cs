using FarnaBooking.Application.Auth.Dtos;
using FarnaBooking.Application.Auth.Services;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Entities;
using FarnaBooking.Domain.Enums;
using MockQueryable.Moq;
using Moq;

namespace FarnaBooking.Tests;

public class AuthServiceTests
{
    private readonly Mock<IAppDbContext> _db = new();
    private readonly Mock<IPasswordHasher> _hasher = new();
    private readonly Mock<IJwtTokenService> _jwt = new();

    private AuthService Create() => new(_db.Object, _hasher.Object, _jwt.Object);

    private void SetupUsers(params User[] users)
    {
        var mock = users.AsQueryable().BuildMockDbSet();
        _db.Setup(d => d.Users).Returns(mock.Object);
    }

    // ===== LoginAsync =====

    [Fact]
    public async Task LoginAsync_UnknownLogin_ThrowsUnauthorized()
    {
        SetupUsers(); // пустая таблица

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            Create().LoginAsync(new LoginRequest("nobody", "pass")));
    }

    [Fact]
    public async Task LoginAsync_WrongPassword_ThrowsUnauthorized()
    {
        SetupUsers(new User { Id = 1, Login = "admin", PasswordHash = "hash", Role = Role.Admin });
        _hasher.Setup(h => h.Verify("wrong", "hash")).Returns(false);

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            Create().LoginAsync(new LoginRequest("admin", "wrong")));
    }

    [Fact]
    public async Task LoginAsync_ValidCredentials_ReturnsTokens()
    {
        var user = new User { Id = 1, Login = "admin", PasswordHash = "hash", Role = Role.Admin, FullName = "Админ" };
        SetupUsers(user);
        _hasher.Setup(h => h.Verify("secret", "hash")).Returns(true);
        _jwt.Setup(j => j.GenerateAccessToken(1, Role.Admin, null)).Returns("access-token");
        _jwt.Setup(j => j.GenerateRefreshToken(1, Role.Admin, null, It.IsAny<TimeSpan>())).Returns("refresh-token");

        var result = await Create().LoginAsync(new LoginRequest("admin", "secret"));

        Assert.Equal("access-token", result.AccessToken);
        Assert.Equal("refresh-token", result.RefreshToken);
        Assert.Equal(1, result.User.Id);
        Assert.Equal(Role.Admin, result.User.Role);
    }

    [Fact]
    public async Task LoginAsync_RememberTrue_UsesLongRefreshLifetime()
    {
        var user = new User { Id = 1, Login = "admin", PasswordHash = "hash", Role = Role.Admin, FullName = "Админ" };
        SetupUsers(user);
        _hasher.Setup(h => h.Verify("secret", "hash")).Returns(true);
        _jwt.Setup(j => j.GenerateAccessToken(1, Role.Admin, null)).Returns("at");

        TimeSpan capturedLifetime = default;
        _jwt.Setup(j => j.GenerateRefreshToken(1, Role.Admin, null, It.IsAny<TimeSpan>()))
            .Callback<int, Role, int?, TimeSpan>((_, _, _, lt) => capturedLifetime = lt)
            .Returns("rt");

        await Create().LoginAsync(new LoginRequest("admin", "secret", Remember: true));

        Assert.Equal(TimeSpan.FromDays(90), capturedLifetime);
    }

    // ===== RefreshAsync =====

    [Fact]
    public async Task RefreshAsync_InvalidToken_ThrowsUnauthorized()
    {
        _jwt.Setup(j => j.ValidateRefreshToken("bad-token")).Returns((JwtPayload?)null);

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            Create().RefreshAsync(new RefreshRequest("bad-token")));
    }

    [Fact]
    public async Task RefreshAsync_ValidToken_ReturnsNewTokens()
    {
        var payload = new JwtPayload(1, Role.Admin, null);
        _jwt.Setup(j => j.ValidateRefreshToken("old-refresh")).Returns(payload);
        _jwt.Setup(j => j.GenerateAccessToken(1, Role.Admin, null)).Returns("new-access");
        _jwt.Setup(j => j.GenerateRefreshToken(1, Role.Admin, null, It.IsAny<TimeSpan>())).Returns("new-refresh");

        var result = await Create().RefreshAsync(new RefreshRequest("old-refresh"));

        Assert.Equal("new-access", result.AccessToken);
        Assert.Equal("new-refresh", result.RefreshToken);
    }
}
