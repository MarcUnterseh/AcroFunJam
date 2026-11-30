using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Repertoire.WithdrawMastery;

/// <summary>
/// Withdraws a mastery for one role (ADR 0043), under the lock of the mastery, without reading the Catalog: withdrawing what is absent
/// changes nothing (M4); a mastery left without role is deleted by the repository (M3).
/// </summary>
internal sealed class WithdrawMasteryHandler(IMasteryRepository masteries, IMasteryLock masteryLock, IUnitOfWork unitOfWork, TimeProvider clock)
    : ICommandHandler<WithdrawMastery, bool>
{
    public Task<Result<bool>> Handle(WithdrawMastery command, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(command);
        var id = new MasteryId(command.Practitioner, command.Item);
        return masteryLock.Run(id, async lockedCt =>
        {
            var mastery = await masteries.Find(id, lockedCt) ?? Mastery.NotYetDeclared(command.Practitioner, command.Item);
            mastery.Withdraw(command.Role, clock.GetUtcNow());
            masteries.Save(mastery);
            return await unitOfWork.SaveChanges(lockedCt);
        }, ct);
    }
}
