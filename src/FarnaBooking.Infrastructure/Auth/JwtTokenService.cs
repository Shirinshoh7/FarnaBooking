using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Enums;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using AppJwtPayload = FarnaBooking.Application.Common.Interfaces.JwtPayload;

namespace FarnaBooking.Infrastructure.Auth;

public class JwtOptions
{
    public string AccessSecret { get; set; } = string.Empty;
    public string RefreshSecret { get; set; } = string.Empty;
    public int AccessLifetimeMinutes { get; set; } = 15;
    public string Issuer { get; set; } = "FarnaBooking";
    public string Audience { get; set; } = "FarnaBooking";
}

public class JwtTokenService : IJwtTokenService
{
    private readonly JwtOptions _options;
    private readonly JwtSecurityTokenHandler _handler = new();

    public JwtTokenService(IOptions<JwtOptions> options)
    {
        _options = options.Value;
    }

    public string GenerateAccessToken(int userId, Role role, int? doctorId)
    {
        return GenerateToken(userId, role, doctorId, _options.AccessSecret,
            TimeSpan.FromMinutes(_options.AccessLifetimeMinutes));
    }

    public string GenerateRefreshToken(int userId, Role role, int? doctorId, TimeSpan lifetime)
    {
        return GenerateToken(userId, role, doctorId, _options.RefreshSecret, lifetime);
    }

    public AppJwtPayload? ValidateRefreshToken(string token)
    {
        try
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.RefreshSecret));
            var parameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = _options.Issuer,
                ValidAudience = _options.Audience,
                IssuerSigningKey = key,
                ClockSkew = TimeSpan.Zero
            };

            var principal = _handler.ValidateToken(token, parameters, out _);
            var userId = int.Parse(principal.FindFirst("uid")!.Value);
            var role = Enum.Parse<Role>(principal.FindFirst(ClaimTypes.Role)!.Value);
            var doctorIdStr = principal.FindFirst("did")?.Value;
            int? doctorId = string.IsNullOrEmpty(doctorIdStr) ? null : int.Parse(doctorIdStr);

            return new AppJwtPayload(userId, role, doctorId);
        }
        catch
        {
            return null;
        }
    }

    private string GenerateToken(int userId, Role role, int? doctorId, string secret, TimeSpan lifetime)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new("uid", userId.ToString()),
            new(ClaimTypes.Role, role.ToString()),
            new(ClaimTypes.NameIdentifier, userId.ToString()),
        };
        if (doctorId.HasValue)
            claims.Add(new Claim("did", doctorId.Value.ToString()));

        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            expires: DateTime.UtcNow.Add(lifetime),
            signingCredentials: credentials
        );

        return _handler.WriteToken(token);
    }
}
