using System.Net;
using System.Text.Json;
using FarnaBooking.Application.Common.Exceptions;
using FluentValidation;

namespace FarnaBooking.Api.Middleware;

/// <summary>
/// Глобальный перехватчик ошибок: AppException → правильный HTTP код,
/// ValidationException → 400 с деталями, всё прочее → 500.
/// </summary>
public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (ValidationException ex)
        {
            await WriteError(context, HttpStatusCode.BadRequest, "Validation failed",
                ex.Errors.Select(e => new { field = e.PropertyName, message = e.ErrorMessage }));
        }
        catch (AppException ex)
        {
            await WriteError(context, (HttpStatusCode)ex.StatusCode, ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception");
            await WriteError(context, HttpStatusCode.InternalServerError, "Internal server error");
        }
    }

    private static async Task WriteError(HttpContext ctx, HttpStatusCode status, string message, object? details = null)
    {
        ctx.Response.StatusCode = (int)status;
        ctx.Response.ContentType = "application/json";
        var payload = JsonSerializer.Serialize(new { error = message, details },
            new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase });
        await ctx.Response.WriteAsync(payload);
    }
}
