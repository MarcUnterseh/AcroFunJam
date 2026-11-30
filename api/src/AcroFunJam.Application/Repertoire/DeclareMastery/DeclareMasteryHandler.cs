using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Repertoire.DeclareMastery;

/// <summary>
/// Declares a mastery (ADR 0043): the Catalog says first whether the element is published (M7); then, under the lock of the mastery,
/// the mastery is read (none yet: not declared), declared and saved. Declaring again changes nothing (M4).
/// </summary>
internal sealed class DeclareMasteryHandler(
    IMasteryRepository masteries, IMasteryLock masteryLock, IPublishedCatalogItems catalog, IUnitOfWork unitOfWork, TimeProvider clock)
    : ICommandHandler<DeclareMastery, bool>
{
    public async Task<Result<bool>> Handle(DeclareMastery command, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(command);
        var described = await catalog.Describe([command.Item], ct);
        if (described.IsFailure) return described.Error!;
        var published = described.Value!.Require(command.Item);
        if (published.IsFailure) return published.Error!;

        var id = new MasteryId(command.Practitioner, command.Item);
        return await masteryLock.Run(id, async lockedCt =>
        {
            var mastery = await masteries.Find(id, lockedCt) ?? Mastery.NotYetDeclared(command.Practitioner, command.Item);
            mastery.Declare(command.Role, clock.GetUtcNow());
            masteries.Save(mastery);
            return await unitOfWork.SaveChanges(lockedCt);
        }, ct);
    }
}
