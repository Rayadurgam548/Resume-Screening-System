const mongoose = require('mongoose');

const CandidateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide candidate name'],
  },
  email: {
    type: String,
    required: [true, 'Please provide candidate email address'],
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please fill a valid email address',
    ],
  },
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true,
  },
  resumePath: {
    type: String,
  },
  parsedText: {
    type: String,
  },
  baselineScore: {
    type: Number,
    default: 0,
  },
  semanticReport: {
    match_justification: String,
    swot: {
      strengths: [String],
      weaknesses: [String],
      opportunities: [String],
      threats: [String],
    },
    missing_skills: [String],
    suggested_role_level: String,
    recommendation_status: {
      type: String,
      enum: ['Shortlist', 'Interview', 'Reject', 'Review'],
      default: 'Review',
    },
  },
  pipelineStage: {
    type: String,
    enum: ['Inbox', 'Screening', 'Shortlisted', 'Interviewing', 'Rejected'],
    default: 'Inbox',
  },
  processingProgress: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Candidate', CandidateSchema);
