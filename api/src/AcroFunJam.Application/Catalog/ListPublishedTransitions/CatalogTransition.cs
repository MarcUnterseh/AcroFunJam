using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Catalog.ListPublishedTransitions;

/// <summary>
/// Read model of a published transition as the list of the catalog presents it (story 15b, R11): its poses under their current names
/// and its difficulties; neither description, tags nor videos.
/// </summary>
public sealed record CatalogTransition(TransitionId Id, TransitionName? Name, TransitionPose From, TransitionPose To, Difficulty Difficulty);

/// <summary>A pose of a listed transition: its identifier and its current name.</summary>
public sealed record TransitionPose(PoseId Id, PoseName Name);
