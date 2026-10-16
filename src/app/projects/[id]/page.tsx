import { ProjectLifecycle } from "@/components/project-lifecycle";
import { Tabs } from "@/components/ui/primitives";
import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatIDR, formatDate } from "@/lib/utils";
import {
  Briefcase,
  Calendar,
  Clock,
  DollarSign,
  User,
  CheckCircle2,
  AlertCircle,
  FileText,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  ExternalLink,
  Star,
  ChevronRight,
  ShieldCheck,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ProjectProposalsList } from "@/components/project-proposals-list";
import { ProjectMilestonesTracker } from "@/components/project-milestones-tracker";
import { ProjectTalentBidForm } from "@/components/project-talent-bid-form";
import { ProjectReviewForm } from "@/components/project-review-form";


export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  const project = await prisma.project.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
    },
    include: {
      client: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          city: true,
          businessProfile: true,
        },
      },
      selectedTalent: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          talentProfile: true,
        },
      },
      proposals: {
        include: {
          talent: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              city: true,
              talentProfile: {
                include: {
                  skills: {
                    include: { skill: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      contracts: {
        include: {
          milestones: {
            orderBy: { order: "asc" },
          },
        },
      },
      reviews: {
        include: {
          author: {
            select: { id: true, name: true, avatarUrl: true, role: true },
          },
        },
      },
    },
  });

  if (!project) {
    notFound();
  }

  if (project.status === "DRAFT") {
    if (!user || (user.id !== project.clientId && user.role !== "ADMIN")) {
      notFound();
    }
  }

  const isOwner = user?.id === project.clientId;
  const isSelectedTalent = user?.id === project.selectedTalentId;
  const activeContract = project.contracts[0];
  const userProposal = user ? project.proposals.find((p) => p.talentId === user.id) : null;

  const hasReviewed = user ? project.reviews.some((r) => r.authorId === user.id) : false;

  let suggestedTech: string[] = [];
  if (project.aiSuggestedStack) {
    try {
      suggestedTech = JSON.parse(project.aiSuggestedStack);
    } catch {
      suggestedTech = [];
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "OPEN":
        return <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">Menerima Penawaran</Badge>;
      case "IN_PROGRESS":
        return <Badge variant="default" className="bg-blue-100 text-blue-800">Sedang Dikerjakan</Badge>;
      case "COMPLETED":
        return <Badge variant="accent" className="bg-amber-100 text-amber-800">Selesai</Badge>;
      case "DRAFT":
        return <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300">Draft Belum Dipublikasikan</Badge>;
      case "CANCELLED":
        return <Badge variant="danger">Dibatalkan</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {project.status === "DRAFT" && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-sm">Proyek ini masih berstatus Draft</p>
              <p className="text-xs text-amber-700">Proyek belum dapat dilihat oleh talenta publik sampai Anda mempublikasikannya.</p>
            </div>
            <Link
              href={`/projects/create?draftId=${project.id}`}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg shadow-sm whitespace-nowrap transition-colors"
            >
              Lanjutkan Pengisian & Publikasikan
            </Link>
          </div>
        )}
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-6">
          <Link href="/projects" className="hover:text-blue-600">
            Daftar Project
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium truncate max-w-xs">{project.title}</span>
        </div>

        {/* Project Header Banner */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {getStatusBadge(project.status)}
                <Badge variant="outline" className="text-xs">
                  {project.category}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  Kompleksitas: {project.complexityLevel}
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                {project.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  Dipublikasikan: {formatDate(project.createdAt)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-slate-400" />
                  Target: {project.estimatedDuration}
                </span>
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <User className="h-4 w-4 text-slate-400" />
                  Klien: {project.client.businessProfile?.companyName || project.client.name} ({project.client.city || "Indonesia"})
                </span>
              </div>
            </div>

            {/* Budget Box */}
            <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200/80 shrink-0 text-left lg:text-right">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Anggaran Project (IDR)
              </span>
              <p className="text-xl sm:text-2xl font-semibold text-blue-700 mt-0.5">
                {formatIDR(project.budgetMin)} - {formatIDR(project.budgetMax)}
              </p>
              <div className="flex items-center lg:justify-end gap-1.5 mt-2 text-xs text-emerald-700 font-medium">
                <ShieldCheck className="h-4 w-4" />
                <span>Kolaborasi berbasis milestone</span>
              </div>
            </div>
          </div>
        </div>

        <ProjectLifecycle status={project.status} selected={!!project.selectedTalentId} milestones={activeContract?.milestones || []} reviewed={project.reviews.length > 0} />
        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-8">
<Tabs label="Bagian workspace project" tabs={[{id:"overview",label:"Overview",content:<>            {/* Description & Scope */}
            <Card className="border border-slate-200/90 bg-white">
              <CardContent className="p-6 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-3">
                    Deskripsi & Ruang Lingkup Pekerjaan
                  </h3>
                  <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed whitespace-pre-line text-sm">
                    {project.description}
                  </div>
                </div>

                {/* AI Tech Stack suggestions */}
                {suggestedTech.length > 0 && (
                  <div className="pt-4 border-t border-slate-100">
                    <span className="text-xs font-bold text-slate-800 block mb-2 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                      Rekomendasi Tech Stack dari AI:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {suggestedTech.map((tech, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200/60"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

</>},{id:"proposals",label:"Proposals",content:<>            {/* PROPOSALS SECTION (Visible to Owner, or if Talent hasn't submitted yet) */}
            {project.status === "OPEN" && (
              <div className="space-y-6">
                {/* For Client: List received proposals */}
                {isOwner && (
                  <div className="space-y-4">
                    <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <span>Proposal Masuk ({project.proposals.length})</span>
                    </h3>
                    <ProjectProposalsList
                      proposals={project.proposals}
                      projectId={project.id}
                    />
                  </div>
                )}

                {/* For Talents: Submit proposal form */}
                {user?.role === "TALENT" && !isOwner && (
                  <div className="space-y-4">
                    {userProposal ? (
                      <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200">
                        <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm mb-2">
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          <span>Anda Sudah Mengajukan Proposal</span>
                        </div>
                        <p className="text-xs text-emerald-700">
                          Penawaran Anda sebesar <strong>{formatIDR(userProposal.proposedBudget)}</strong> ({userProposal.proposedDuration}) sedang direview oleh klien. Anda dapat berdiskusi via pesan.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                          <Send className="h-5 w-5 text-blue-600" />
                          <span>Kirim Proposal / Penawaran</span>
                        </h3>
                        <ProjectTalentBidForm
                          project={project}
                          currentUserId={user.id}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
</>},{id:"milestones",label:"Milestones & Payments",content:<>            {/* CONTRACT & MILESTONES SECTION (If In Progress or Completed) */}
            {activeContract && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                    <span>Progress Milestone & Pembayaran Escrow</span>
                  </h3>
                  <Badge variant="secondary" className="font-semibold">
                    Kontrak Aktif: {formatIDR(activeContract.totalAmount)}
                  </Badge>
                </div>

                <ProjectMilestonesTracker
                  contract={activeContract}
                  projectId={project.id}
                  isClient={isOwner}
                  isTalent={isSelectedTalent}
                  currentUserId={user?.id || ""}
                />
              </div>
            )}

{!activeContract && <p className="text-sm text-slate-500 py-8">Milestone tersedia setelah talent dipilih dan kontrak dibuat.</p>}</>},{id:"reviews",label:"Reviews",content:<>            {/* REVIEWS & RATINGS (If Completed) */}
            {project.status === "COMPLETED" && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
                  <span>Ulasan & Testimoni Project</span>
                </h3>

                <Card className="border border-slate-200/90 bg-white">
                  <CardContent className="p-6 space-y-4">
                    {project.reviews.length === 0 ? (
                      <p className="text-xs text-slate-500">Belum ada review yang diserahkan.</p>
                    ) : (
                      <div className="space-y-4">
                        {project.reviews.map((rev) => (
                          <div key={rev.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs">
                                  {rev.author.name.charAt(0)}
                                </div>
                                <div>
                                  <span className="font-bold text-xs text-slate-900">{rev.author.name}</span>
                                  <span className="text-xs text-slate-400 block">{rev.roleType === "CLIENT_TO_TALENT" ? "UMKM (Klien)" : "Talenta IT"}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                {[...Array(rev.rating)].map((_, i) => (
                                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                ))}
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed italic">
                              &ldquo;{rev.comment}&rdquo;
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Review Form if user is party to contract and hasn't reviewed yet */}
                    {(isOwner || isSelectedTalent) && !hasReviewed && activeContract && (
                      <ProjectReviewForm
                        projectId={project.id}
                        contractId={activeContract.id}
                        receiverId={isOwner ? activeContract.talentId : activeContract.clientId}
                        roleType={isOwner ? "CLIENT_TO_TALENT" : "TALENT_TO_CLIENT"}
                      />
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

{project.status !== "COMPLETED" && <p className="text-sm text-slate-500 py-8">Ulasan tersedia setelah project selesai.</p>}</>}]} />          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            {/* Client Info Card */}
            <Card className="border border-slate-200/90 bg-white">
              <CardContent className="p-6 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Tentang Pemilik Project
                </h4>

                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                    {project.client.avatarUrl ? (
                      <img src={project.client.avatarUrl} alt={project.client.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-blue-600 text-white font-bold">
                        {project.client.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900 text-sm">{project.client.name}</h5>
                    <p className="text-xs text-slate-500">{project.client.businessProfile?.companyName || "UMKM Mandiri"}</p>
                    <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
                      <CheckCircle2 className="h-3 w-3" /> Akun Terverifikasi
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 text-xs space-y-1.5 text-slate-600">
                  <p><span className="text-slate-400">Sektor Usaha:</span> {project.client.businessProfile?.industry || "UMKM"}</p>
                  <p><span className="text-slate-400">Lokasi:</span> {project.client.city || "Indonesia"}</p>
                </div>

                {/* Direct message button */}
                {user && !isOwner && (
                  <Link href={`/messages?recipientId=${project.clientId}&projectId=${project.id}`} className="block w-full">
                    <Button variant="outline" className="w-full text-xs font-semibold flex items-center justify-center gap-1.5 h-10">
                      <MessageSquare className="h-4 w-4" />
                      <span>Chat Pemilik Project</span>
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>

            {/* Selected Talent Card (If Assigned) */}
            {project.selectedTalent && (
              <Card className="border border-emerald-200/80 bg-emerald-50/40">
                <CardContent className="p-6 space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Talenta Yang Dipilih
                  </h4>

                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      {project.selectedTalent.avatarUrl ? (
                        <img src={project.selectedTalent.avatarUrl} alt={project.selectedTalent.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-emerald-600 text-white font-bold">
                          {project.selectedTalent.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div>
                      <h5 className="font-bold text-slate-900 text-sm">{project.selectedTalent.name}</h5>
                      <p className="text-xs text-blue-600 font-medium">{project.selectedTalent.talentProfile?.title}</p>
                      <div className="flex items-center gap-1 mt-0.5 text-xs text-slate-700">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span className="font-bold">{project.selectedTalent.talentProfile?.rating.toFixed(1)}</span>
                      </div>
                    </div>
                  </div>

                  {user && isOwner && (
                    <Link href={`/messages?recipientId=${project.selectedTalentId}&projectId=${project.id}`} className="block w-full">
                      <Button className="w-full text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 h-10">
                        <MessageSquare className="h-4 w-4" />
                        <span>Chat Talenta IT</span>
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Escrow Guarantee Box */}
            <div className="p-5 rounded-2xl bg-slate-100/80 border border-slate-200 text-xs text-slate-600 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <span>Jaminan Transaksi Solusiku</span>
              </div>
              <p className="leading-relaxed text-xs">
                Dana pembayaran disimpan di sistem pembayaran bertahap Solusiku. Talenta baru menerima dana setelah hasil pekerjaan Anda setujui. Jika terjadi ketidaksesuaian, tim mediasi kami siap membantu.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
