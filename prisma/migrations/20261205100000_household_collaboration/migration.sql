CREATE TABLE "ChoreTradeRequest" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "proposerId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "offeredAssignmentId" TEXT NOT NULL,
    "requestedAssignmentId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),
    CONSTRAINT "ChoreTradeRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ChoreEditProposal" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "choreId" TEXT NOT NULL,
    "proposerId" TEXT NOT NULL,
    "proposedTitle" TEXT NOT NULL,
    "proposedDescription" TEXT NOT NULL,
    "proposedFrequency" TEXT NOT NULL,
    "proposedEffortScore" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ChoreEditProposal_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ChoreEditVote" (
    "id" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "approved" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ChoreEditVote_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "HouseholdMessage" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "HouseholdMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ChoreTradeRequest_householdId_status_createdAt_idx" ON "ChoreTradeRequest"("householdId", "status", "createdAt");
CREATE INDEX "ChoreTradeRequest_recipientId_status_idx" ON "ChoreTradeRequest"("recipientId", "status");
CREATE INDEX "ChoreEditProposal_householdId_status_createdAt_idx" ON "ChoreEditProposal"("householdId", "status", "createdAt");
CREATE INDEX "ChoreEditProposal_choreId_status_idx" ON "ChoreEditProposal"("choreId", "status");
CREATE UNIQUE INDEX "ChoreEditVote_proposalId_userId_key" ON "ChoreEditVote"("proposalId", "userId");
CREATE INDEX "ChoreEditVote_userId_idx" ON "ChoreEditVote"("userId");
CREATE INDEX "HouseholdMessage_householdId_createdAt_idx" ON "HouseholdMessage"("householdId", "createdAt");

ALTER TABLE "ChoreTradeRequest" ADD CONSTRAINT "ChoreTradeRequest_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChoreTradeRequest" ADD CONSTRAINT "ChoreTradeRequest_proposerId_fkey" FOREIGN KEY ("proposerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChoreTradeRequest" ADD CONSTRAINT "ChoreTradeRequest_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChoreTradeRequest" ADD CONSTRAINT "ChoreTradeRequest_offeredAssignmentId_fkey" FOREIGN KEY ("offeredAssignmentId") REFERENCES "ChoreAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChoreTradeRequest" ADD CONSTRAINT "ChoreTradeRequest_requestedAssignmentId_fkey" FOREIGN KEY ("requestedAssignmentId") REFERENCES "ChoreAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChoreEditProposal" ADD CONSTRAINT "ChoreEditProposal_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChoreEditProposal" ADD CONSTRAINT "ChoreEditProposal_choreId_fkey" FOREIGN KEY ("choreId") REFERENCES "Chore"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChoreEditProposal" ADD CONSTRAINT "ChoreEditProposal_proposerId_fkey" FOREIGN KEY ("proposerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChoreEditVote" ADD CONSTRAINT "ChoreEditVote_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "ChoreEditProposal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChoreEditVote" ADD CONSTRAINT "ChoreEditVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HouseholdMessage" ADD CONSTRAINT "HouseholdMessage_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HouseholdMessage" ADD CONSTRAINT "HouseholdMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
