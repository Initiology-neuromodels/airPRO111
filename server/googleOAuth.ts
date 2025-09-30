import { OAuth2Client } from 'google-auth-library';
import { storage } from './storage';
import { AuthService } from './auth';

export interface GoogleUserInfo {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  locale: string;
}

export class GoogleOAuthService {
  private client: OAuth2Client;

  constructor() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    
    if (!clientId || !clientSecret) {
      throw new Error('Google OAuth credentials not configured');
    }

    this.client = new OAuth2Client(clientId, clientSecret);
  }

  async getOAuthUrl(redirectUri: string, state?: string): Promise<string> {
    const authUrl = this.client.generateAuthUrl({
      access_type: 'offline',
      scope: ['profile', 'email'],
      redirect_uri: redirectUri,
      state: state,
    });
    return authUrl;
  }

  async handleCallback(code: string, redirectUri: string): Promise<{ user: any; token: string }> {
    try {
      console.log('🔄 Starting Google OAuth token exchange...');
      console.log('🔗 Code:', code.substring(0, 20) + '...');
      console.log('🔗 Redirect URI:', redirectUri);
      
      // Exchange code for tokens
      const { tokens } = await this.client.getToken({
        code,
        redirect_uri: redirectUri,
      });
      
      console.log('✅ Successfully exchanged code for tokens');

      this.client.setCredentials(tokens);

      // Get user info from Google
      const userInfo = await this.getUserInfo(tokens.access_token!);

      // Check if user already exists
      let user = await storage.getUserByEmail(userInfo.email);

      if (user) {
        // User exists, log them in
        const sessionToken = AuthService.generateSessionToken();
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
        
        await storage.createSession({
          userId: user.id,
          token: sessionToken,
          expiresAt
        });

        // Remove password from response
        const { password: _, ...userWithoutPassword } = user;
        return { user: userWithoutPassword, token: sessionToken };
      } else {
        // User doesn't exist, create new account
        const newUser = await storage.createUser({
          username: userInfo.given_name || userInfo.name || 'User',
          email: userInfo.email,
          password: 'google-oauth', // Placeholder password for OAuth users
          settings: {
            darkMode: false,
            defaultModel: 'gpt-4o',
            autoSave: true
          }
        });

        const sessionToken = AuthService.generateSessionToken();
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
        
        await storage.createSession({
          userId: newUser.id,
          token: sessionToken,
          expiresAt
        });

        // Remove password from response
        const { password: _, ...userWithoutPassword } = newUser;
        return { user: userWithoutPassword, token: sessionToken };
      }
    } catch (error) {
      console.error('❌ Google OAuth error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        fullError: error
      });
      
      // Проверим, если это ошибка от Google API
      if (error && typeof error === 'object' && 'response' in error) {
        const response = (error as any).response;
        console.error('❌ Google API response error:', {
          status: response?.status,
          statusText: response?.statusText,
          data: response?.data
        });
      }
      
      throw new Error('Failed to authenticate with Google: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }

  private async getUserInfo(accessToken: string): Promise<GoogleUserInfo> {
    const response = await fetch(`https://www.googleapis.com/oauth2/v1/userinfo?access_token=${accessToken}`);
    
    if (!response.ok) {
      throw new Error('Failed to get user info from Google');
    }

    return await response.json();
  }
}

// Make Google OAuth service optional - only create if credentials are provided
export const googleOAuthService = (() => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  
  if (!clientId || !clientSecret) {
    console.warn('⚠️ Google OAuth credentials not configured - Google login will be disabled');
    return null;
  }
  
  try {
    return new GoogleOAuthService();
  } catch (error) {
    console.error('❌ Failed to initialize Google OAuth service:', error);
    return null;
  }
})();
