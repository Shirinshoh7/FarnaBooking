using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Application.Users.Dtos;
using FarnaBooking.Domain.Entities;
using FarnaBooking.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Application.Users.Services;

public interface IUserService
{
    Task<List<StaffUserDto>> GetStaffAsync(CancellationToken ct = default);
    Task<CreateStaffResponse> CreateStaffAsync(CreateStaffRequest request, CancellationToken ct = default);
    Task<StaffUserDto> UpdateStaffAsync(int id, UpdateStaffRequest request, CancellationToken ct = default);
    Task DeleteStaffAsync(int id, CancellationToken ct = default);
}

public class UserService : IUserService
{
    private readonly IAppDbContext _db;
    private readonly IPasswordHasher _hasher;
    private readonly ISmsService _sms;

    public UserService(IAppDbContext db, IPasswordHasher hasher, ISmsService sms)
    {
        _db = db;
        _hasher = hasher;
        _sms = sms;
    }

    public async Task<List<StaffUserDto>> GetStaffAsync(CancellationToken ct = default)
    {
        return await _db.Users
            .Where(u => u.Role == Role.Consultant || u.Role == Role.Doctor)
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new StaffUserDto(
                u.Id, u.Role, u.FullName, u.Phone, u.Login, u.DoctorId, u.CreatedAt))
            .ToListAsync(ct);
    }

    public async Task<CreateStaffResponse> CreateStaffAsync(CreateStaffRequest request, CancellationToken ct = default)
    {
        // 1. Валидация: для роли Doctor нужен doctorId
        if (request.Role == Role.Doctor && !request.DoctorId.HasValue)
            throw new BadRequestException("doctorId required for doctor accounts");

        // 2. Один врач — один аккаунт
        if (request.Role == Role.Doctor)
        {
            var exists = await _db.Users.AnyAsync(u => u.DoctorId == request.DoctorId, ct);
            if (exists) throw new ConflictException("This doctor already has an account");
        }

        // 3. Уникальный логин на основе имени
        var login = await GenerateUniqueLoginAsync(request.FullName, ct);

        // 4. Случайный пароль (8 символов)
        var password = GeneratePassword();

        // 5. Сохраняем
        var user = new User
        {
            Role = request.Role,
            FullName = request.FullName,
            Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone,
            DoctorId = request.Role == Role.Doctor ? request.DoctorId : null,
            Login = login,
            PasswordHash = _hasher.Hash(password)
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        // 6. По желанию — отправить креды по SMS
        if (request.SendSms == true && !string.IsNullOrEmpty(user.Phone))
        {
            await _sms.SendRawAsync(user.Phone,
                $"Farna Euroclinic. Логин: {login} Пароль: {password}",
                "credentials", ct: ct);
        }

        return new CreateStaffResponse(
            user.Id, user.Role, user.FullName, user.Phone,
            user.Login, password, user.DoctorId);
    }

    public async Task<StaffUserDto> UpdateStaffAsync(int id, UpdateStaffRequest request, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
            ?? throw new NotFoundException("User not found");

        if (request.FullName != null) user.FullName = request.FullName;
        if (request.Phone != null) user.Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone;

        if (!string.IsNullOrEmpty(request.Login) && request.Login != user.Login)
        {
            var taken = await _db.Users.AnyAsync(u => u.Login == request.Login && u.Id != id, ct);
            if (taken) throw new ConflictException("Login already taken");
            user.Login = request.Login;
        }

        if (!string.IsNullOrEmpty(request.Password))
            user.PasswordHash = _hasher.Hash(request.Password);

        await _db.SaveChangesAsync(ct);

        return new StaffUserDto(user.Id, user.Role, user.FullName, user.Phone,
            user.Login, user.DoctorId, user.CreatedAt);
    }

    public async Task DeleteStaffAsync(int id, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
            ?? throw new NotFoundException("User not found");
        if (user.Role == Role.Admin)
            throw new BadRequestException("Cannot delete admin user");

        _db.Users.Remove(user);
        await _db.SaveChangesAsync(ct);
    }

    // ===== Утилиты =====

    private async Task<string> GenerateUniqueLoginAsync(string fullName, CancellationToken ct)
    {
        var baseLogin = TransliterateAndSlugify(fullName);
        var candidate = baseLogin;
        var attempt = 0;
        while (await _db.Users.AnyAsync(u => u.Login == candidate, ct))
        {
            attempt++;
            candidate = $"{baseLogin}{attempt}";
            if (attempt > 50)
                candidate = $"{baseLogin}{RandomNumberGenerator.GetInt32(1000, 9999)}";
        }
        return candidate;
    }

    /// <summary>Транслитерация и нормализация имени в логин: "Иван Петров" → "ivan.petrov".</summary>
    private static string TransliterateAndSlugify(string fullName)
    {
        var map = new Dictionary<char, string>
        {
            ['а']="a",['б']="b",['в']="v",['г']="g",['д']="d",['е']="e",['ё']="yo",['ж']="zh",
            ['з']="z",['и']="i",['й']="y",['к']="k",['л']="l",['м']="m",['н']="n",['о']="o",
            ['п']="p",['р']="r",['с']="s",['т']="t",['у']="u",['ф']="f",['х']="kh",['ц']="ts",
            ['ч']="ch",['ш']="sh",['щ']="sch",['ъ']="",['ы']="y",['ь']="",['э']="e",['ю']="yu",['я']="ya"
        };

        var sb = new StringBuilder();
        foreach (var ch in fullName.ToLower(CultureInfo.InvariantCulture))
        {
            if (map.TryGetValue(ch, out var tr)) sb.Append(tr);
            else if (ch is >= 'a' and <= 'z' or >= '0' and <= '9') sb.Append(ch);
            else if (ch == ' ') sb.Append('.');
        }
        var result = sb.ToString().Trim('.');
        if (string.IsNullOrEmpty(result)) result = "user";
        if (result.Length > 30) result = result[..30];
        return result;
    }

    private static string GeneratePassword(int length = 8)
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
        var sb = new StringBuilder();
        for (var i = 0; i < length; i++)
            sb.Append(chars[RandomNumberGenerator.GetInt32(chars.Length)]);
        return sb.ToString();
    }
}
