import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL         = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin":  "*",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }

  const corsHeaders = {
    "Access-Control-Allow-Origin":  "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Content-Type": "application/json",
  };

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    const supabaseUser = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    // Удаляем файлы из Storage (progress photos). list() отдаёт максимум 100
    // файлов за раз (дефолтный limit) — без пагинации у пользователя с
    // историей больше 100 фото прогресса часть файлов молча оставалась бы
    // висеть в bucket после "удаления" аккаунта.
    //
    // offset всегда 0: список в bucket "сжимается" после каждого remove(),
    // поэтому инкремент offset пропускал бы файлы, сдвинувшиеся на освободившиеся
    // позиции — часть файлов из середины никогда бы не попала под удаление.
    const PAGE_SIZE = 100;
    let removedPhotos = 0;
    let listErrored   = false;
    for (;;) {
      const { data: photos, error: listError } = await supabaseAdmin.storage
        .from("progress-photos")
        .list(user.id, { limit: PAGE_SIZE, offset: 0 });
      if (listError) {
        listErrored = true;
        console.error("[delete-account] storage list error:", listError.message);
        break;
      }
      if (!photos?.length) break;

      const paths = photos.map((p: any) => `${user.id}/${p.name}`);
      const { data: removed, error: removeError } = await supabaseAdmin.storage
        .from("progress-photos")
        .remove(paths);
      if (removeError) {
        listErrored = true;
        console.error("[delete-account] storage remove error:", removeError.message);
        break;
      }
      removedPhotos += removed?.length ?? 0;

      if (photos.length < PAGE_SIZE) break;
    }
    console.log(
      `[delete-account] user=${user.id} removedPhotos=${removedPhotos} storageCleanupErrors=${listErrored}`,
    );

    // Удаляем auth user — CASCADE удалит все связанные данные в БД
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user.id);
    if (deleteError) {
      console.error("[delete-account] deleteUser error:", deleteError.message);
      return new Response(JSON.stringify({ error: "Internal server error" }), { status: 500, headers: corsHeaders });
    }

    console.log(`[delete-account] user=${user.id} account deleted successfully`);
    return new Response(JSON.stringify({ success: true }), { headers: corsHeaders });

  } catch (err: any) {
    console.error("[delete-account] error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: corsHeaders },
    );
  }
});
