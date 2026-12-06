import { supabase } from "@/integrations/supabase/client";
import { roadmapSchema, type RoadmapPlan } from "./compoundingRoadmap";

export async function loadRoadmap(ownerId: string): Promise<RoadmapPlan | null> {
  const { data, error } = await supabase.from("journal_compounding_plans").select("plan").eq("owner_id", ownerId).maybeSingle();
  if (error) throw new Error("Your saved plan could not be loaded. Try again before saving changes.");
  if (!data) return null;
  const parsed = roadmapSchema.safeParse(data.plan);
  if (!parsed.success) throw new Error("Your saved plan needs checking. It has not been overwritten.");
  return parsed.data;
}

export async function saveRoadmap(ownerId: string, plan: RoadmapPlan) {
  const valid = roadmapSchema.parse(plan);
  const { error } = await supabase.from("journal_compounding_plans").upsert({ owner_id: ownerId, plan: valid, updated_at: new Date().toISOString() });
  if (error) throw new Error("Your plan was not saved. Please try again.");
}