export class SharingManager {
  constructor(dataProvider) {
    this.dataProvider = dataProvider;
    this.shareLinkDiv = document.getElementById('share-link');
    this.setupEventListeners();
  }

  setupEventListeners() {
    const shareBtn = document.getElementById('share-btn');
    if (shareBtn) shareBtn.onclick = () => this.generateShareableLink();
  }

  async generateShareableLink() {
    try {
      const uid = this.dataProvider.getUserId();
      if (!uid) throw new Error("Not authenticated");

      await this.dataProvider.createShareLink();
      
      const shareUrl = `${window.location.origin}${window.location.pathname}?uid=${uid}`;
      
      this.shareLinkDiv.innerHTML = `
        <div class="alert alert-success">
          <strong>Shareable link:</strong><br>
          <a href="${shareUrl}" target="_blank" class="text-break">${shareUrl}</a>
          <hr class="my-2">
          <small class="text-muted">
            <strong>Cache parameters:</strong><br>
            • Add <code>&dev=true</code> to bypass cache and show debug info<br>
            • Add <code>&cache</code> to show cache status info
          </small>
        </div>
      `;
    } catch (error) {
      console.error('Error generating shareable link:', error);
      this.shareLinkDiv.innerHTML = '<div class="alert alert-danger">Error generating link. Please try again.</div>';
    }
  }
}
