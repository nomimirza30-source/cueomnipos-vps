using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SnookerTableManagement.Core.Application.Dtos;
using SnookerTableManagement.Core.Domain.Entities;
using SnookerTableManagement.Infrastructure.Persistence;

namespace SnookerTableManagement.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SyncController : ControllerBase
{
    private readonly SnookerDbContext _context;

    public SyncController(SnookerDbContext context)
    {
        _context = context;
    }

    [HttpPost("sessions")]
    public async Task<ActionResult<SyncResponseDto>> SyncSessions([FromBody] List<SessionSyncDto> sessions)
    {
        var response = new SyncResponseDto();

        foreach (var sessionDto in sessions)
        {
            try
            {
                // check idempotency
                var existing = await _context.Sessions
                    .AnyAsync(s => s.SyncId == sessionDto.SyncId);

                if (existing)
                {
                    response.SyncedIds.Add(sessionDto.SyncId);
                    continue;
                }

                var session = new TableSession
                {
                    Id = sessionDto.Id == Guid.Empty ? Guid.NewGuid() : sessionDto.Id,
                    TableId = sessionDto.TableId,
                    StartTime = sessionDto.StartTime,
                    EndTime = sessionDto.EndTime,
                    BillingType = sessionDto.BillingType,
                    TotalAmount = sessionDto.TotalAmount,
                    SyncId = sessionDto.SyncId,
                    IsSynced = true
                };

                foreach (var itemDto in sessionDto.Items)
                {
                    session.Items.Add(new SessionItem
                    {
                        InventoryItemId = itemDto.InventoryItemId,
                        Quantity = itemDto.Quantity,
                        PricePerItem = itemDto.PricePerItem
                    });
                }

                _context.Sessions.Add(session);
                
                // Update Table Status if session is active
                if (session.EndTime == null)
                {
                    var table = await _context.Tables.FindAsync(session.TableId);
                    if (table != null) table.Status = Core.Domain.Enums.TableStatus.Occupied;
                }
                else
                {
                     var table = await _context.Tables.FindAsync(session.TableId);
                     if (table != null) table.Status = Core.Domain.Enums.TableStatus.Available;
                }

                await _context.SaveChangesAsync();
                response.SyncedIds.Add(sessionDto.SyncId);
            }
            catch (Exception)
            {
                response.FailedIds.Add(sessionDto.SyncId);
            }
        }

        return Ok(response);
    }
}
