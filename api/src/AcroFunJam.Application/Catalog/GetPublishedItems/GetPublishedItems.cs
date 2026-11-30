using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Catalog.GetPublishedItems;

/// <summary>
/// The published elements among these identifiers, in one batch (Open Host Service of the Catalog, story 15, ADR 0043): an identifier
/// missing from the result is not a published pose or transition.
/// </summary>
public sealed record GetPublishedItems(IReadOnlyCollection<PoseId> Poses, IReadOnlyCollection<TransitionId> Transitions);

/// <summary>A published pose under its current name.</summary>
public sealed record PublishedPoseItem(PoseId Id, PoseName Name);

/// <summary>A published transition: its optional name and its poses under their current names.</summary>
public sealed record PublishedTransitionItem(TransitionId Id, TransitionName? Name, PublishedPoseItem From, PublishedPoseItem To);

/// <summary>The published poses and transitions found.</summary>
public sealed record PublishedCatalogItems(IReadOnlyList<PublishedPoseItem> Poses, IReadOnlyList<PublishedTransitionItem> Transitions);
