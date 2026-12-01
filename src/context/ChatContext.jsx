import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as api from "../api/client";
import { useAuth } from "./AuthContext";

const ChatContext = createContext(null);

export const DEFAULT_MODEL = "free";
export const MODELS = [DEFAULT_MODEL];

export const MODEL_METADATA = {
  free: {
    name: "Jupiter Auto",
    provider: "Auto (Multi-Provider)",
    desc: "Dynamic multi-provider failover (Groq -> OpenRouter -> Gemini)",
    badge: "Auto",
    speed: "Ultra Fast",
  },
  "openrouter/free": {
    name: "Jupiter Free",
    provider: "OpenRouter",
    desc: "Fast, intelligent, everyday reasoning",
    badge: "Free",
    speed: "Fast",
  },
};

const STORAGE_MODEL = "jupiter-chat.model";
const STORAGE_WEB_SEARCH = "jupiter-chat.webSearch";

export function ChatProvider({ children }) {
  const { user, requestAuth, loading: authLoading } = useAuth();
  const userRef = useRef(user);
  userRef.current = user;

  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [temporaryMessages, setTemporaryMessages] = useState([]);
  const [isTemporaryChat, setIsTemporaryChat] = useState(false);

  const [loadingChats, setLoadingChats] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [model, setModel] = useState(DEFAULT_MODEL);
  const [webSearch, setWebSearch] = useState(false);
  const [modelMetadata, setModelMetadata] = useState(MODEL_METADATA);
  const [activeModels, setActiveModels] = useState(MODELS);

  const [drafts, setDrafts] = useState({});
  const [newChatNonce, setNewChatNonce] = useState(0);
  const streamsRef = useRef(new Map());
  const skipLoadChatIdRef = useRef(null);
  const [streamingChatIds, setStreamingChatIds] = useState(new Set());

  useEffect(() => {
    (async () => {
      try {
        const [savedModel, savedSearch] = await Promise.all([
          AsyncStorage.getItem(STORAGE_MODEL),
          AsyncStorage.getItem(STORAGE_WEB_SEARCH),
        ]);
        if (savedModel) setModel(savedModel);
        if (savedSearch !== null) setWebSearch(savedSearch === "true");
      } catch {}
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_MODEL, model).catch(() => {});
  }, [model]);

  const toggleWebSearch = useCallback(() => {
    setWebSearch((prev) => {
      const next = !prev;
      AsyncStorage.setItem(STORAGE_WEB_SEARCH, String(next)).catch(() => {});
      return next;
    });
  }, []);

  const loadModels = useCallback(async () => {
    try {
      const res = await api.getModels();
      if (res?.success && Array.isArray(res.models) && res.models.length > 0) {
        const ids = res.models.map((m) => m.modelId);
        setActiveModels(ids);
        const meta = { ...MODEL_METADATA };
        res.models.forEach((m) => {
          meta[m.modelId] = {
            name: m.name,
            provider: m.provider,
            desc: m.desc || "",
            badge: m.badge || "Pro",
            speed: m.speed || "Balanced",
          };
        });
        setModelMetadata(meta);
        setModel((current) =>
          ids.includes(current)
            ? current
            : res.defaultModel || ids[0] || DEFAULT_MODEL
        );
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!authLoading) loadModels();
  }, [authLoading, loadModels]);

  const loadChats = useCallback(async () => {
    if (!userRef.current) {
      setChats([]);
      setLoadingChats(false);
      return;
    }
    setLoadingChats(true);
    try {
      const list = await api.getRecentChats();
      setChats(list);
    } catch {
    } finally {
      setLoadingChats(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) loadChats();
  }, [authLoading, user, loadChats]);

  useEffect(() => {
    if (isTemporaryChat) return;
    if (!activeChatId) {
      setMessages([]);
      setLoadingMessages(false);
      return;
    }
    if (skipLoadChatIdRef.current === String(activeChatId)) {
      skipLoadChatIdRef.current = null;
      return;
    }

    let cancelled = false;
    setLoadingMessages(true);
    setError("");

    api
      .getMessages(activeChatId)
      .then((data) => {
        if (!cancelled) setMessages(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load messages.");
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeChatId, isTemporaryChat]);

  const currentKey = isTemporaryChat
    ? "temporary"
    : activeChatId
    ? String(activeChatId)
    : `new:${newChatNonce}`;
  const draft = drafts[currentKey] || "";

  const setDraft = useCallback(
    (text) => {
      setDrafts((prev) => ({ ...prev, [currentKey]: text }));
    },
    [currentKey]
  );

  const visibleMessages = isTemporaryChat ? temporaryMessages : messages;

  const activeChat = useMemo(() => {
    if (isTemporaryChat || !activeChatId) return null;
    return chats.find((c) => String(c._id) === String(activeChatId)) || null;
  }, [chats, activeChatId, isTemporaryChat]);

  const streamKeyForCurrent = isTemporaryChat
    ? "temporary"
    : activeChatId
    ? String(activeChatId)
    : "new";

  const isSending = streamingChatIds.has(streamKeyForCurrent);

  const selectChat = useCallback((id) => {
    setIsTemporaryChat(false);
    setActiveChatId(id);
  }, []);

  const newChat = useCallback(() => {
    setIsTemporaryChat(false);
    setActiveChatId(null);
    setMessages([]);
    setNewChatNonce((n) => n + 1);
  }, []);

  const toggleTemporaryChat = useCallback(() => {
    setIsTemporaryChat((prev) => {
      const next = !prev;
      if (next) {
        setTemporaryMessages([]);
      }
      return next;
    });
  }, []);

  const stopStreaming = useCallback(() => {
    const controller = streamsRef.current.get(streamKeyForCurrent);
    if (controller) {
      controller.abort();
      streamsRef.current.delete(streamKeyForCurrent);
    }
    setStreamingChatIds((prev) => {
      const next = new Set(prev);
      next.delete(streamKeyForCurrent);
      return next;
    });
  }, [streamKeyForCurrent]);

  const send = useCallback(
    async (text) => {
      const prompt = (text || "").trim();
      if (!prompt) return;
      if (!userRef.current) {
        requestAuth("login");
        return;
      }

      const tempMode = isTemporaryChat;
      const streamKey = tempMode
        ? "temporary"
        : activeChatId
        ? String(activeChatId)
        : "new";

      if (streamsRef.current.has(streamKey)) return;

      const abortController = new AbortController();
      streamsRef.current.set(streamKey, abortController);
      setStreamingChatIds((prev) => new Set(prev).add(streamKey));
      setError("");

      const userMsgId = `temp-user-${Date.now()}`;
      const assistantMsgId = `temp-asst-${Date.now()}`;

      const userMessage = {
        _id: userMsgId,
        reactKey: userMsgId,
        role: "user",
        content: prompt,
        createdAt: new Date().toISOString(),
      };

      const placeholderAssistant = {
        _id: assistantMsgId,
        reactKey: assistantMsgId,
        role: "assistant",
        content: "",
        streaming: true,
        createdAt: new Date().toISOString(),
      };

      const setTargetMessages = tempMode ? setTemporaryMessages : setMessages;
      const historySnapshot = tempMode
        ? temporaryMessages
            .filter((m) => !m.error && m.content)
            .map(({ role, content }) => ({ role, content }))
        : [];

      setTargetMessages((prev) => [...prev, userMessage, placeholderAssistant]);

      let accumulatedContent = "";
      let accumulatedReasoning = "";
      let newServerChatId = null;

      try {
        await api.streamMessage({
          content: prompt,
          chatId: tempMode ? undefined : activeChatId,
          model,
          webSearch,
          temporary: tempMode,
          history: historySnapshot,
          signal: abortController.signal,
          onEvent: (event, payload) => {
            if (event === "reasoning") {
              const reset = typeof payload === "object" && Boolean(payload?.reset);
              const piece =
                typeof payload === "string"
                  ? payload
                  : payload?.text || payload?.reasoning || "";
              accumulatedReasoning = reset ? piece : accumulatedReasoning + piece;
              setTargetMessages((prev) =>
                prev.map((msg) =>
                  msg._id === assistantMsgId
                    ? { ...msg, reasoning: accumulatedReasoning, streaming: true }
                    : msg
                )
              );
            } else if (event === "token" || event === "chunk" || event === "content") {
              const piece =
                typeof payload === "string"
                  ? payload
                  : payload?.text || payload?.content || "";
              accumulatedContent += piece;
              setTargetMessages((prev) =>
                prev.map((msg) =>
                  msg._id === assistantMsgId
                    ? {
                        ...msg,
                        content: accumulatedContent,
                        reasoning: accumulatedReasoning,
                        streaming: true,
                      }
                    : msg
                )
              );
            } else if (
              !tempMode &&
              (event === "chat" || event === "chatId" || event === "chat_created")
            ) {
              const id = payload?.chatId || payload?.id;
              if (id) {
                newServerChatId = id;
                setChats((prev) => [
                  {
                    _id: id,
                    topic: payload.topic || prompt.slice(0, 40),
                    model,
                    updatedAt: new Date().toISOString(),
                  },
                  ...prev.filter((c) => String(c._id) !== String(id)),
                ]);
              }
            } else if (event === "done" || event === "finish") {
              if (!tempMode && payload?.chatId) {
                newServerChatId = payload.chatId;
                setChats((prev) =>
                  prev.map((c) =>
                    String(c._id) === String(payload.chatId)
                      ? { ...c, topic: payload.topic || c.topic }
                      : c
                  )
                );
              }
              setTargetMessages((prev) =>
                prev.map((msg) =>
                  msg._id === assistantMsgId
                    ? {
                        ...msg,
                        content:
                          payload?.reply || payload?.content || accumulatedContent,
                        reasoning: payload?.reasoning || accumulatedReasoning,
                        streaming: false,
                        usage: payload?.usage,
                        _id: payload?.messageId || msg._id,
                      }
                    : msg
                )
              );
            } else if (event === "error") {
              throw new Error(payload?.message || "An error occurred.");
            }
          },
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Failed to send message.");
          setTargetMessages((prev) =>
            prev.map((msg) =>
              msg._id === assistantMsgId
                ? {
                    ...msg,
                    content:
                      accumulatedContent ||
                      "*(Error generating response. Please try again.)*",
                    streaming: false,
                    error: true,
                  }
                : msg
            )
          );
        } else {
          setTargetMessages((prev) =>
            prev.map((msg) =>
              msg._id === assistantMsgId ? { ...msg, streaming: false } : msg
            )
          );
        }
      } finally {
        streamsRef.current.delete(streamKey);
        setStreamingChatIds((prev) => {
          const next = new Set(prev);
          next.delete(streamKey);
          return next;
        });

        if (!tempMode) {
          if (newServerChatId && String(activeChatId) !== String(newServerChatId)) {
            skipLoadChatIdRef.current = String(newServerChatId);
            setActiveChatId(newServerChatId);
            loadChats();
          } else if (activeChatId) {
            loadChats();
          }
        }
      }
    },
    [
      activeChatId,
      isTemporaryChat,
      temporaryMessages,
      model,
      webSearch,
      loadChats,
      requestAuth,
    ]
  );

  const handleDeleteChat = useCallback(
    async (idToDelete) => {
      try {
        await api.deleteChat(idToDelete);
        setChats((prev) => prev.filter((c) => String(c._id) !== String(idToDelete)));
        if (String(activeChatId) === String(idToDelete)) {
          newChat();
        }
      } catch (err) {
        setError(err.message || "Failed to delete chat.");
      }
    },
    [activeChatId, newChat]
  );

  const clearAllChats = useCallback(async () => {
    try {
      await Promise.allSettled(chats.map((c) => api.deleteChat(c._id)));
      setChats([]);
      newChat();
    } catch (err) {
      setError(err.message || "Failed to clear conversations.");
    }
  }, [chats, newChat]);

  const editUserMessage = useCallback(
    async (_msgId, newText) => {
      await send(newText);
      return true;
    },
    [send]
  );

  return (
    <ChatContext.Provider
      value={{
        chats,
        activeChat,
        activeChatId,
        selectChat,
        messages: visibleMessages,
        loadingChats,
        loadingMessages,
        error,
        setError,
        model,
        setModel,
        webSearch,
        toggleWebSearch,
        MODELS: activeModels,
        MODEL_METADATA: modelMetadata,
        draft,
        setDraft,
        send,
        stopStreaming,
        isSending,
        isTemporaryChat,
        toggleTemporaryChat,
        newChat,
        searchQuery,
        setSearchQuery,
        deleteTarget,
        setDeleteTarget,
        handleDeleteChat,
        clearAllChats,
        editUserMessage,
        loadChats,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used within a ChatProvider");
  return ctx;
}
