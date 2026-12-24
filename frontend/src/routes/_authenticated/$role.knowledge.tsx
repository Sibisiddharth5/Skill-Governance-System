import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { MessageSquare, Plus, Check, X, Archive, Globe, Users, User } from "lucide-react";

export const Route = createFileRoute("/_authenticated/$role/knowledge")({
  component: KnowledgePage,
});

const STATUS_BADGE: Record<string, any> = {
  draft: { variant: "secondary", label: "Draft" },
  submitted: { variant: "default", label: "Submitted" },
  approved: { variant: "default", label: "Approved" },
  shared: { variant: "default", label: "Shared" },
  rejected: { variant: "destructive", label: "Rejected" },
  archived: { variant: "outline", label: "Archived" },
};

const SCOPE_ICON: Record<string, any> = {
  org: Globe,
  team: Users,
  selected: User,
};

function KnowledgePage() {
  const { user, isAdmin, isManager } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState("feed");

  const { data: posts } = useQuery({
    queryKey: ["knowledge-posts"],
    queryFn: () => apiFetch<any[]>("/api/knowledge/posts"),
  });

  // Posts pending manager review (submitted status, author reports to me or admin sees all)
  const pendingReview = (posts ?? []).filter((p: any) =>
    p.status === "submitted" && (isAdmin || isManager)
  );

  // My own posts
  const myPosts = (posts ?? []).filter((p: any) => p.author_id === user?.id);

  // Feed: approved + shared posts visible to current user
  const feedPosts = (posts ?? []).filter((p: any) =>
    p.status === "shared" || (p.status === "approved" && isAdmin)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-page-title">Knowledge Sharing</h1>
          <p className="text-muted-foreground">Share innovations and learnings. Posts require manager approval before sharing.</p>
        </div>
        <NewPostDialog onCreated={() => qc.invalidateQueries({ queryKey: ["knowledge-posts"] })} />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="feed">Feed</TabsTrigger>
          <TabsTrigger value="mine">My Posts ({myPosts.length})</TabsTrigger>
          {(isAdmin || isManager) && (
            <TabsTrigger value="review">
              Review Queue
              {pendingReview.length > 0 && (
                <Badge variant="destructive" className="ml-2 h-4 w-4 p-0 text-[10px] flex items-center justify-center">
                  {pendingReview.length}
                </Badge>
              )}
            </TabsTrigger>
          )}
          {isAdmin && <TabsTrigger value="all">All Posts</TabsTrigger>}
        </TabsList>

        <TabsContent value="feed" className="mt-4 space-y-4">
          {feedPosts.length === 0 && <p className="text-sm text-muted-foreground">No shared posts yet.</p>}
          {feedPosts.map((p: any) => <PostCard key={p.id} post={p} showActions={false} />)}
        </TabsContent>

        <TabsContent value="mine" className="mt-4 space-y-4">
          {myPosts.length === 0 && <p className="text-sm text-muted-foreground">You haven't posted anything yet.</p>}
          {myPosts.map((p: any) => <PostCard key={p.id} post={p} showActions={true} isOwn={true} />)}
        </TabsContent>

        {(isAdmin || isManager) && (
          <TabsContent value="review" className="mt-4 space-y-4">
            {pendingReview.length === 0 && <p className="text-sm text-muted-foreground">No posts pending review.</p>}
            {pendingReview.map((p: any) => (
              <ReviewCard key={p.id} post={p} isAdmin={isAdmin} onDone={() => qc.invalidateQueries({ queryKey: ["knowledge-posts"] })} />
            ))}
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="all" className="mt-4 space-y-4">
            {(posts ?? []).length === 0 && <p className="text-sm text-muted-foreground">No posts yet.</p>}
            {(posts ?? []).map((p: any) => (
              <PostCard key={p.id} post={p} showActions={true} isAdmin={isAdmin} />
            ))}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function NewPostDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [visibility, setVisibility] = useState("org");

  const create = useMutation({
    mutationFn: () =>
      apiFetch("/api/knowledge/posts", {
        method: "POST",
        body: JSON.stringify({
          title,
          body,
          skill_tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
          visibility,
        }),
      }),
    onSuccess: () => {
      toast.success("Post submitted for manager review");
      setOpen(false);
      setTitle(""); setBody(""); setTags(""); setVisibility("org");
      onCreated();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />New post</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Share something</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground">Your post will be submitted for manager review before being shared.</p>
        <div className="space-y-3 mt-2">
          <div><Label>Title *</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div><Label>Body *</Label><Textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} /></div>
          <div><Label>Skill tags (comma-separated)</Label><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="React, AWS, Python" /></div>
          <div>
            <Label>Share scope (after approval)</Label>
            <Select value={visibility} onValueChange={setVisibility}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="org">Org-wide</SelectItem>
                <SelectItem value="team">Team only</SelectItem>
                <SelectItem value="selected">Selected users</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => create.mutate()} disabled={!title || !body || create.isPending} className="w-full">
            Submit for review
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ReviewCard({ post, isAdmin, onDone }: { post: any; isAdmin: boolean; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [scope, setScope] = useState(post.visibility ?? "org");
  const [overrideReason, setOverrideReason] = useState("");

  const approve = useMutation({
    mutationFn: () =>
      apiFetch(`/api/knowledge/posts/${post.id}/approve`, {
        method: "PATCH",
        body: JSON.stringify({ visibility: scope, override_reason: isAdmin ? overrideReason || undefined : undefined }),
      }),
    onSuccess: () => { toast.success("Approved and shared"); onDone(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const reject = useMutation({
    mutationFn: () => {
      if (!reason.trim()) throw new Error("Rejection reason is required");
      return apiFetch(`/api/knowledge/posts/${post.id}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ rejection_reason: reason, override_reason: isAdmin ? overrideReason || undefined : undefined }),
      });
    },
    onSuccess: () => { toast.success("Rejected"); onDone(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="border-amber-200 bg-amber-50/30">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">{post.title}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              by {post.author_name ?? "—"} · {new Date(post.created_at).toLocaleDateString()}
            </p>
          </div>
          <Badge variant="default">Pending Review</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm whitespace-pre-wrap">{post.body}</p>
        {(post.skill_tags ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1">{post.skill_tags.map((t: string) => <Badge key={t} variant="outline">{t}</Badge>)}</div>
        )}
        <div className="grid gap-3 pt-2 border-t">
          <div>
            <Label className="text-xs">Share scope</Label>
            <Select value={scope} onValueChange={setScope}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="org">Org-wide</SelectItem>
                <SelectItem value="team">Team only</SelectItem>
                <SelectItem value="selected">Selected users</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Rejection reason (required if rejecting)</Label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejection…" />
          </div>
          {isAdmin && (
            <div>
              <Label className="text-xs">Admin override reason (if overriding manager)</Label>
              <Input value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} placeholder="Override reason (mandatory for admin override)…" />
            </div>
          )}
          <div className="flex gap-2">
            <Button size="sm" onClick={() => approve.mutate()} disabled={approve.isPending}>
              <Check className="mr-2 h-4 w-4" />Approve & Share
            </Button>
            <Button size="sm" variant="destructive" onClick={() => reject.mutate()} disabled={reject.isPending}>
              <X className="mr-2 h-4 w-4" />Reject
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PostCard({ post, showActions, isOwn = false, isAdmin = false }: {
  post: any; showActions: boolean; isOwn?: boolean; isAdmin?: boolean;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [comment, setComment] = useState("");
  const [showComments, setShowComments] = useState(false);
  const ScopeIcon = SCOPE_ICON[post.visibility] ?? Globe;
  const badge = STATUS_BADGE[post.status] ?? STATUS_BADGE.draft;

  const { data: comments } = useQuery({
    queryKey: ["kc", post.id],
    enabled: showComments,
    queryFn: async () => {
      const data = await apiFetch<any>(`/api/knowledge/posts/${post.id}`);
      return data.comments ?? [];
    },
  });

  const addComment = useMutation({
    mutationFn: () =>
      apiFetch(`/api/knowledge/posts/${post.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: comment }),
      }),
    onSuccess: () => { setComment(""); qc.invalidateQueries({ queryKey: ["kc", post.id] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const archive = useMutation({
    mutationFn: () =>
      apiFetch(`/api/knowledge/posts/${post.id}/archive`, { method: "PATCH" }),
    onSuccess: () => { toast.success("Archived"); qc.invalidateQueries({ queryKey: ["knowledge-posts"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: () => apiFetch(`/api/knowledge/posts/${post.id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["knowledge-posts"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">{post.title}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {post.author_name ?? "—"} · {new Date(post.created_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ScopeIcon className="h-4 w-4 text-muted-foreground" />
            <Badge variant={badge.variant}>{badge.label}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{post.body}</p>
        {(post.skill_tags ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1">
            {post.skill_tags.map((t: string) => <Badge key={t} variant="outline">{t}</Badge>)}
          </div>
        )}

        {post.rejection_reason && (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            Rejected: {post.rejection_reason}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(post.status === "shared" || post.status === "approved") && (
            <Button variant="ghost" size="sm" onClick={() => setShowComments((v) => !v)}>
              <MessageSquare className="mr-1 h-4 w-4" />{showComments ? "Hide" : `Comments (${post.comments_count ?? 0})`}
            </Button>
          )}
          {showActions && (isOwn || isAdmin) && post.status !== "archived" && (
            <Button size="sm" variant="ghost" onClick={() => archive.mutate()}>
              <Archive className="mr-1 h-4 w-4" />Archive
            </Button>
          )}
          {showActions && isAdmin && (
            <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => remove.mutate()}>
              Delete
            </Button>
          )}
        </div>

        {showComments && (
          <div className="space-y-3 border-t pt-3">
            {(comments ?? []).map((c: any) => (
              <div key={c.id} className="rounded-md bg-muted/40 p-2 text-sm">
                <p className="text-xs font-medium">{c.author_name ?? "—"}</p>
                <p>{c.body}</p>
              </div>
            ))}
            <div className="flex gap-2">
              <Input placeholder="Add a comment…" value={comment} onChange={(e) => setComment(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && comment) addComment.mutate(); }} />
              <Button onClick={() => addComment.mutate()} disabled={!comment || addComment.isPending}>Send</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
