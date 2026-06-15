# Multi-stage build для оптимизации размера образа
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Сначала копируем только csproj — кеш для restore
COPY Directory.Build.props ./
COPY src/FarnaBooking.Domain/FarnaBooking.Domain.csproj src/FarnaBooking.Domain/
COPY src/FarnaBooking.Application/FarnaBooking.Application.csproj src/FarnaBooking.Application/
COPY src/FarnaBooking.Infrastructure/FarnaBooking.Infrastructure.csproj src/FarnaBooking.Infrastructure/
COPY src/FarnaBooking.Api/FarnaBooking.Api.csproj src/FarnaBooking.Api/
RUN dotnet restore src/FarnaBooking.Api/FarnaBooking.Api.csproj

# Теперь весь исходный код
COPY src/ src/
RUN dotnet publish src/FarnaBooking.Api/FarnaBooking.Api.csproj -c Release -o /app/publish --no-restore

# Финальный образ — только runtime
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

# Часовой пояс Душанбе
RUN apt-get update && apt-get install -y --no-install-recommends tzdata && rm -rf /var/lib/apt/lists/*
ENV TZ=Asia/Dushanbe

COPY --from=build /app/publish .

# Папка для фотографий
RUN mkdir -p /app/uploads

EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080

ENTRYPOINT ["dotnet", "FarnaBooking.Api.dll"]
