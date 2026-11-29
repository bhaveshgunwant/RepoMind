import mongoose from 'mongoose';

const fileSnippetSchema = new mongoose.Schema(
  {
    path: String,
    size: Number,
    language: String,
    content: String,
  },
  { _id: false }
);

const repositoryAnalysisSchema = new mongoose.Schema(
  {
    analysisId: { type: String, required: true, unique: true, index: true },
    owner: { type: String, required: true },
    repo: { type: String, required: true },
    repoUrl: { type: String, required: true },
    branch: { type: String, required: true },
    metadata: {
      description: String,
      stars: Number,
      forks: Number,
      defaultBranch: String,
      language: String,
      topics: [String],
      license: String,
      isPrivate: Boolean,
      updatedAt: String,
    },
    treeSummary: {
      totalFiles: Number,
      totalDirectories: Number,
      topLevelEntries: [String],
      filePaths: [String],
    },
    techStack: [String],
    dependencies: {
      runtime: [String],
      dev: [String],
      other: [String],
    },
    architectureSummary: {
      purpose: String,
      architecture: String,
      majorComponents: [String],
      entryPoints: [String],
    },
    keyFiles: [fileSnippetSchema],
    generatedReadme: { type: String, default: '' },
    generatedContext: { type: String, default: '' },
  },
  { timestamps: true }
);

export const RepositoryAnalysis = mongoose.model('RepositoryAnalysis', repositoryAnalysisSchema);
