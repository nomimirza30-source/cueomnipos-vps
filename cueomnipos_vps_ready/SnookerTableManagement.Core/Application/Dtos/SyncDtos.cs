using System;
using System.Collections.Generic;
using SnookerTableManagement.Core.Domain.Enums;

namespace SnookerTableManagement.Core.Application.Dtos;

public class SessionSyncDto
{
    public Guid Id { get; set; }
    public Guid TableId { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public BillingType BillingType { get; set; }
    public decimal TotalAmount { get; set; }
    public string SyncId { get; set; } = string.Empty; // UUID from client
    public List<SessionItemSyncDto> Items { get; set; } = new();
}

public class SessionItemSyncDto
{
    public Guid InventoryItemId { get; set; }
    public int Quantity { get; set; }
    public decimal PricePerItem { get; set; }
}

public class SyncResponseDto
{
    public List<string> SyncedIds { get; set; } = new();
    public List<string> FailedIds { get; set; } = new();
}
