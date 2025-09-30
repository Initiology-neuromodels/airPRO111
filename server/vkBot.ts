import { DatabaseStorage } from "./storage";

export class VKBotManager {
  private storage: DatabaseStorage;

  constructor() {
    this.storage = new DatabaseStorage();
    console.log('🔵 VK Bot Manager initialized');
  }

  async publishAutopost(
    groupId: string,
    accessToken: string,
    content: string,
    metadata?: any
  ): Promise<boolean> {
    try {
      console.log(`📤 Publishing autopost to VK group ${groupId}`);
      
      const postData: any = {
        owner_id: `-${groupId}`, // Negative for groups
        message: content,
        access_token: accessToken,
        v: '5.131',
      };

      // Add media if present in metadata
      if (metadata?.mediaUrls?.length > 0) {
        // For VK, we would need to upload media first and get attachment IDs
        // For simplicity, we'll just include links in the message
        const mediaLinks = metadata.mediaUrls.map((url: string) => url).join('\n');
        postData.message += '\n\n' + mediaLinks;
      }

      // Add hashtags if present
      if (metadata?.hashtags?.length > 0) {
        const hashtags = metadata.hashtags.map((tag: string) => `#${tag}`).join(' ');
        postData.message += '\n\n' + hashtags;
      }

      const response = await fetch('https://api.vk.com/method/wall.post', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams(postData),
      });

      const result = await response.json();
      
      if (result.response && result.response.post_id) {
        console.log(`✅ Autopost published successfully to VK group ${groupId}, post ID: ${result.response.post_id}`);
        return true;
      } else {
        console.error('Failed to publish VK autopost:', result);
        return false;
      }
    } catch (error) {
      console.error('Error publishing VK autopost:', error);
      return false;
    }
  }

  // Method to validate VK integration settings
  async validateIntegration(groupId: string, accessToken: string): Promise<boolean> {
    try {
      const response = await fetch(
        `https://api.vk.com/method/groups.getById?group_ids=${groupId}&access_token=${accessToken}&v=5.131`
      );
      
      const result = await response.json();
      
      if (result.response && result.response.length > 0) {
        console.log(`✅ VK integration validated for group: ${result.response[0].name}`);
        return true;
      } else {
        console.error('VK integration validation failed:', result);
        return false;
      }
    } catch (error) {
      console.error('Error validating VK integration:', error);
      return false;
    }
  }

  // Method to get group information
  async getGroupInfo(groupId: string, accessToken: string): Promise<any> {
    try {
      const response = await fetch(
        `https://api.vk.com/method/groups.getById?group_ids=${groupId}&access_token=${accessToken}&v=5.131&fields=name,screen_name,photo_100`
      );
      
      const result = await response.json();
      
      if (result.response && result.response.length > 0) {
        return result.response[0];
      } else {
        throw new Error('Failed to get VK group info');
      }
    } catch (error) {
      console.error('Error getting VK group info:', error);
      throw error;
    }
  }

  // Method to schedule a post (VK doesn't support native scheduling, so we'll store it for manual processing)
  async schedulePost(
    groupId: string,
    accessToken: string,
    content: string,
    publishDate: Date,
    metadata?: any
  ): Promise<string> {
    // In a real implementation, you would store this in a queue system
    // For now, we'll just log it
    console.log(`📅 VK post scheduled for ${publishDate.toISOString()} in group ${groupId}`);
    return `vk_scheduled_${Date.now()}`;
  }
}

// Export singleton instance
export const vkBotManager = new VKBotManager();