import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

const activeChannelKeys = new Set<string>();

function channelKey(channelId: string) {
  return channelId;
}

/** 移除同名 channel，避免重复 subscribe / websocket 重连风暴 */
export function removeChannelById(supabase: SupabaseClient, channelId: string) {
  const key = channelKey(channelId);
  activeChannelKeys.delete(key);

  const channels = supabase.getChannels();
  for (const ch of channels) {
    const topic = ch.topic ?? "";
    if (
      topic === channelId ||
      topic === `realtime:${channelId}` ||
      topic.endsWith(`:${channelId}`)
    ) {
      void supabase.removeChannel(ch);
    }
  }
}

/** 离开页面 / 切换会话时卸载 channel */
export async function teardownChannel(
  supabase: SupabaseClient,
  channel: RealtimeChannel | null,
  channelId?: string
) {
  if (channelId) {
    activeChannelKeys.delete(channelKey(channelId));
  }
  if (!channel) return;
  await supabase.removeChannel(channel);
}

/**
 * 创建并订阅 channel；会先清理同 id 的旧订阅。
 * 返回 teardown 函数，应在 useEffect cleanup 中调用。
 */
export function bindRealtimeChannel(
  supabase: SupabaseClient,
  channelId: string,
  configure: (channel: RealtimeChannel) => RealtimeChannel
): () => void {
  const key = channelKey(channelId);

  if (activeChannelKeys.has(key)) {
    removeChannelById(supabase, channelId);
  }

  removeChannelById(supabase, channelId);
  activeChannelKeys.add(key);

  const channel = configure(supabase.channel(channelId));
  channel.subscribe((status) => {
    if (status === "CHANNEL_ERROR") {
      console.warn(`realtime channel error: ${channelId}`);
    }
    if (status === "CLOSED" || status === "TIMED_OUT") {
      activeChannelKeys.delete(key);
    }
  });

  return () => {
    activeChannelKeys.delete(key);
    void teardownChannel(supabase, channel, channelId);
  };
}

/** 登出时清理所有 realtime 连接 */
export function teardownAllChannels(supabase: SupabaseClient) {
  const channels = [...supabase.getChannels()];
  activeChannelKeys.clear();
  for (const ch of channels) {
    void supabase.removeChannel(ch);
  }
}
