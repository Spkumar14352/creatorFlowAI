import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Film, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TimelineEditorWorkspace } from "@/components/studio/TimelineEditorWorkspace";
import { readWorkspaceRecord, type StoryboardScene } from "@/lib/production/studio-models";

export const Route = createFileRoute("/_authenticated/timeline")({
  head: () => ({
    meta: [
      { title: "Timeline Editor — CreatorFlowAI" },
      { name: "description", content: "Non-destructive multi-track timeline editor & reusable raw master studio." },
    ],
  }),
  component: TimelineStudioPage,
});

function TimelineStudioPage() {
  const savedStoryboard = readWorkspaceRecord<{ projectId?: string; scenes?: StoryboardScene[] } | null>(
    "cf_storyboard_latest",
    null,
  );
  const initialScenes = savedStoryboard?.scenes?.map((s) => ({
    id: s.id,
    label: `Scene ${s.sceneNumber}: ${s.title}`,
    durationSec: s.durationSec,
    voiceover: s.narration || s.dialogue,
  }));

  return (
    <div className="p-4 md:p-6 max-w-[1600px] mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link to="/videos">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
                <Film className="h-5 w-5 text-primary" /> Professional Timeline Editor
              </h1>
              <Badge variant="outline" className="text-[11px]">
                <Layers className="h-3 w-3 mr-1" /> FlowEditor + FlowRender
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Non-destructive multi-track composition · Raw Visual Master reuse across EN / TE / HI · Ctrl+Z Undo/Redo · Space Play/Pause
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/audio-studio">Audio Studio</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/subtitles">Subtitle Studio</Link>
          </Button>
        </div>
      </div>

      <TimelineEditorWorkspace
        projectId={savedStoryboard?.projectId || "timeline-v2-default"}
        initialTitle="CreatorFlowAI Timeline Project"
        initialScenes={initialScenes}
      />
    </div>
  );
}
