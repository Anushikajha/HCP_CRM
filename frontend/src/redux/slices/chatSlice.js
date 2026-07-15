import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Conversational Thunk
export const sendChatMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ message, threadId }, { rejectWithValue }) => {
    try {
      const response = await axios.post('/api/chat', {
        message,
        thread_id: threadId,
        user_id: 1 // Default representative
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.detail || 'Failed to communicate with AI Agent');
    }
  }
);

const initialState = {
  messages: [
    {
      sender: 'ai',
      text: "Hello! I am your AI CRM Assistant. You can tell me details about doctor meetings to log them, schedule followups, or search history.\n\nTry saying: *'Met Dr. Amit Sharma at Apollo Hospital, we discussed OncoBoost, the sentiment was positive.'*"
    }
  ],
  threadId: `thread_${Math.random().toString(36).substring(2, 9)}`,
  extractedData: null,
  actionPerformed: null,
  loading: false,
  error: null
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    resetChat: (state) => {
      state.messages = [initialState.messages[0]];
      state.threadId = `thread_${Math.random().toString(36).substring(2, 9)}`;
      state.extractedData = null;
      state.actionPerformed = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendChatMessage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.messages.push({
          sender: 'ai',
          text: action.payload.response
        });
        state.extractedData = action.payload.extracted_data;
        state.actionPerformed = action.payload.action_performed;
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.messages.push({
          sender: 'ai',
          text: `⚠️ **AI Agent Error:** ${action.payload}. Please verify your GROQ_API_KEY in the backend `.env` file.`
        });
      });
  }
});

export const { addMessage, resetChat } = chatSlice.actions;
export default chatSlice.reducer;
