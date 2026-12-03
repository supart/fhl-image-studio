package top.fangtangyuan.fhlstudio.android

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.json.JSONArray
import org.json.JSONObject
import java.lang.reflect.InvocationTargetException
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.CancellationException
import java.util.concurrent.ConcurrentHashMap

class AndroidJobManagerPureContractTest {
    @Test
    fun `frozen old FHL destinations stop before opening a connection`() {
        for (path in listOf("responses", "images/generations", "images/edits", "models")) {
            val old = "https://WWW.FHL.MOM:443/v1/$path"
            assertTrue(runCatching { checkedUpstreamURL(old) }.exceptionOrNull() is IllegalArgumentException)
            assertEquals("www.007.team", checkedUpstreamURL("https://www.007.team/v1/$path").host)
        }
        assertNull(normalizedOfficialFHLBaseURL("https://www.fhl.mom"))
        assertEquals("https://www.007.team", normalizedOfficialFHLBaseURL("https://www.007.team:443/v1/"))
    }

    @Test
    fun `legacy jpeg preview for png is rebuilt from the saved image`() {
        assertEquals(
            "/images/result.png",
            androidPreviewSourcePath("/images/result.png", "/previews/result-preview.jpg"),
        )
        assertEquals(
            "/previews/result-preview.png",
            androidPreviewSourcePath("/images/result.png", "/previews/result-preview.png"),
        )
        assertEquals(
            "/previews/result-preview.jpg",
            androidPreviewSourcePath("/images/result.webp", "/previews/result-preview.jpg"),
        )
        assertEquals(
            "/images/result.png",
            androidPreviewSourcePath("/images/result.png", ""),
        )
        assertEquals("data:image/png;base64,abc", androidPreviewDataUrl("image/png", "abc"))
        assertEquals("data:image/jpeg;base64,abc", androidPreviewDataUrl("image/jpeg", "abc"))
        assertEquals("", androidPreviewDataUrl("image/png", ""))
    }

    @Test
    fun `empty attach request never replays jobs`() {
        val requestedIds = requestedAndroidJobIdSet(JSONArray())

        assertTrue(requestedIds.isEmpty())
        assertFalse(shouldReplayAttachedJob(requestedIds, "job-1"))
        assertFalse(shouldReplayAttachedJob(requestedIds, ""))
    }

    @Test
    fun `attach replay matches only normalized requested job ids`() {
        val requestedIds = requestedAndroidJobIdSet(
            JSONArray()
                .put(" job-1 ")
                .put("job-1")
                .put("  ")
                .put(JSONObject.NULL)
                .put(42),
        )

        assertEquals(setOf("job-1"), requestedIds)
        assertTrue(shouldReplayAttachedJob(requestedIds, "job-1"))
        assertFalse(shouldReplayAttachedJob(requestedIds, "job-2"))
        assertFalse(shouldReplayAttachedJob(requestedIds, " job-1 "))
    }

    @Test
    fun `transparent prompt instruction is appended once and standard prompts stay unchanged`() {
        val base = "a paper kite"
        val transparent = appendTransparentPromptInstruction(base, true)

        assertEquals(1, transparent.split(transparentImagePromptInstruction).size - 1)
        assertEquals(transparent, appendTransparentPromptInstruction(transparent, true))
        assertEquals(base, appendTransparentPromptInstruction(base, false))
        assertEquals("transparent", normalizedImageBackgroundMode(" Transparent "))
        assertEquals("standard", normalizedImageBackgroundMode(""))
    }

    @Test
    fun `transparent mode is recognized only from the canonical background field`() {
        assertTrue(isTransparentImageBackgroundMode(JSONObject().put("imageBackgroundMode", "transparent")))
        assertTrue(isTransparentImageBackgroundMode(JSONObject().put("imageBackgroundMode", "TRANSPARENT")))
        assertFalse(isTransparentImageBackgroundMode(JSONObject().put("background", "transparent")))
        assertFalse(isTransparentImageBackgroundMode(JSONObject().put("imageBackgroundMode", "standard")))
    }

    @Test
    fun `official FHL image submissions require an exact validated catalog binding`() {
        val standard = validateAndroidImageSubmissionMetadata(
            apiMode = "images",
            baseURL = "https://www.007.team/v1",
            imageBackgroundMode = "standard",
            outputFormat = "jpeg",
            imageModelID = "gpt-image-2",
            imageModelValidatedAt = 1234L,
            imageModelCatalogBaseUrl = "https://www.007.team:443/v1",
            imageModelCatalogProvider = "fhl-secondary",
            provider = "FHL-SECONDARY",
            imageModelAvailable = true,
            imageModelSupportsGenerations = true,
            imageModelSupportsEdits = true,
            imageModelSupportsTransparency = false,
            imageModelCatalogValidationId = "receipt-standard",
        )
        assertEquals("gpt-image-2", standard.imageModelID)
        assertEquals("https://www.007.team", standard.imageModelCatalogBaseUrl)
        assertEquals("fhl-secondary", standard.provider)
        assertEquals("jpeg", standard.outputFormat)

        val transparent = validateAndroidImageSubmissionMetadata(
            apiMode = "responses",
            baseURL = "https://www.007.team",
            imageBackgroundMode = "transparent",
            outputFormat = "PNG",
            imageModelID = "gpt-image-2.5-sunburst",
            imageModelValidatedAt = 5678L,
            imageModelCatalogBaseUrl = "https://www.007.team/v1",
            imageModelCatalogProvider = "fhl",
            provider = "fhl",
            imageModelAvailable = true,
            imageModelSupportsGenerations = true,
            imageModelSupportsEdits = true,
            imageModelSupportsTransparency = true,
            imageModelCatalogValidationId = "receipt-transparent",
        )
        assertEquals("transparent", transparent.imageBackgroundMode)
        assertEquals("png", transparent.outputFormat)
    }

    @Test
    fun `native dynamic model gate accepts future exact ids and rejects fuzzy or invalid ids`() {
        assertTrue(isExactGPTImage2Model("gpt-image-2"))
        assertTrue(isExactGPTImage2Model("gpt-image-2.6-sunburst"))
        assertTrue(isExactGPTImage2Model("gpt-image-2.7-future.v1"))
        assertFalse(isExactGPTImage2Model("gpt-image-20"))
        assertFalse(isExactGPTImage2Model("gpt-image-2.5/../../other"))
        assertTrue(isExactGPTImage2Model("gpt-image-2.5"))
    }

    @Test
    fun `native model proof tuple is exact and capability widening fails closed`() {
        val proven = NativeImageModelCapabilities(true, true, true, false)
        fun mismatch(
            profileId: String = "slot-1",
            slotNumber: Int = 1,
            modelID: String = "gpt-image-2.6",
            baseURL: String = "https://www.007.team",
            provider: String = "fhl",
            fetchedAt: Long = 7000L,
            capabilities: NativeImageModelCapabilities = proven,
        ) = nativeImageModelProofMismatch(
            proofTargets = mapOf("slot-1" to 1),
            proofModelID = "gpt-image-2.6",
            proofBaseURL = "https://www.007.team",
            proofProvider = "fhl",
            proofFetchedAt = 7000L,
            proofCapabilities = proven,
            submittedProfileId = profileId,
            submittedSlotNumber = slotNumber,
            submittedModelID = modelID,
            submittedBaseURL = baseURL,
            submittedProvider = provider,
            submittedFetchedAt = fetchedAt,
            submittedCapabilities = capabilities,
        )

        assertNull(mismatch())
        assertTrue(mismatch(profileId = "slot-2")!!.contains("槽位"))
        assertTrue(mismatch(slotNumber = 2)!!.contains("槽位"))
        assertTrue(mismatch(modelID = "gpt-image-2.7")!!.contains("身份"))
        assertTrue(mismatch(baseURL = "https://other.invalid")!!.contains("身份"))
        assertTrue(mismatch(provider = "other")!!.contains("身份"))
        assertTrue(mismatch(fetchedAt = 7001L)!!.contains("身份"))
        assertTrue(
            mismatch(capabilities = proven.copy(supportsTransparency = true))!!
                .contains("能力快照"),
        )
        assertFalse(
            nativeImageModelAggregateIsNoWiderThanSlot(
                NativeImageModelCapabilities(true, true, true, true),
                NativeImageModelCapabilities(true, true, true, false),
            ),
        )
    }

    @Test
    fun `client submission lookup returns the original group before new validation`() {
        val original = JSONObject()
            .put("groupId", "group-1")
            .put("clientSubmissionId", "submission-1")
        val groups = JSONArray()
            .put(JSONObject().put("groupId", "group-other").put("clientSubmissionId", "submission-other"))
            .put(original)
        assertEquals("group-1", findAndroidJobGroupByClientSubmissionId(groups, "submission-1")?.optString("groupId"))
        assertNull(findAndroidJobGroupByClientSubmissionId(groups, "submission-missing"))
        assertNull(findAndroidJobGroupByClientSubmissionId(groups, ""))
    }

    @Test
    fun `native submission rejects unsupported transparent routes models and stale catalogs`() {
        fun validate(
            apiMode: String = "images",
            baseURL: String = "https://www.007.team",
            background: String = "transparent",
            format: String = "png",
            model: String = "gpt-image-2.5-flare",
            validatedAt: Long = 1234L,
            catalogBaseURL: String = "https://www.007.team",
            catalogProvider: String = "fhl",
            provider: String = "fhl",
            available: Boolean = true,
            supportsGenerations: Boolean = true,
            supportsEdits: Boolean = true,
            supportsTransparency: Boolean = true,
            validationId: String = "receipt-test",
        ) = validateAndroidImageSubmissionMetadata(
            apiMode,
            baseURL,
            background,
            format,
            model,
            validatedAt,
            catalogBaseURL,
            catalogProvider,
            provider,
            available,
            supportsGenerations,
            supportsEdits,
            supportsTransparency,
            validationId,
        )

        assertIllegalArgument { validate(apiMode = "apimart", baseURL = "https://api.apimart.ai") }
        assertIllegalArgument { validate(apiMode = "runninghub", baseURL = "http://127.0.0.1:8117") }
        assertIllegalArgument { validate(model = "gpt-image-2") }
        assertIllegalArgument { validate(model = "gpt-image-2.5") }
        assertIllegalArgument { validate(format = "webp") }
        assertIllegalArgument { validate(validatedAt = 0L) }
        assertIllegalArgument { validate(catalogBaseURL = "https://example.test") }
        assertIllegalArgument { validate(catalogProvider = "fhl-old") }
        assertIllegalArgument {
            validate(
                background = "standard",
                model = "other-image-model",
            )
        }
    }

    @Test
    fun `catalog and job metadata reject credentials controls and unsafe URLs`() {
        assertEquals("https://www.007.team", normalizedSafeImageCatalogBaseURL(" https://www.007.team:443/v1/ "))
        assertEquals("http://127.0.0.1:8080", normalizedSafeImageCatalogBaseURL("http://127.0.0.1:8080/v1"))
        assertEquals("fhl-secondary", safeImageProviderIdentifier(" FHL-SECONDARY "))
        assertEquals("run-123", safeJobMetadataIdentifier(" run-123 ", "requestRunId"))

        assertIllegalArgument { normalizedSafeImageCatalogBaseURL("https://user:secret@www.007.team/v1") }
        assertIllegalArgument { normalizedSafeImageCatalogBaseURL("https://www.007.team/v1?token=secret") }
        assertIllegalArgument { normalizedSafeImageCatalogBaseURL("https://www.007.team/v1#private") }
        assertIllegalArgument { normalizedSafeImageCatalogBaseURL("http://www.007.team/v1") }
        assertIllegalArgument { safeImageProviderIdentifier("Bearer abcdefghijklmnop") }
        assertIllegalArgument { safeJobMetadataIdentifier("run\u0000spoof", "requestRunId") }
        assertIllegalArgument { safeJobMetadataIdentifier("x".repeat(129), "requestRunId") }
    }

    @Test
    fun `transparent validation failures expose one structured error code`() {
        val slot = JSONObject().put("errorCode", "stale")
        putStructuredJobErrorCode(slot, invalidTransparentOutputErrorCode)
        assertEquals("invalid_transparent_output", slot.optString("errorCode"))
        putStructuredJobErrorCode(slot, null)
        assertFalse(slot.has("errorCode"))
    }

    @Test
    fun `api mode normalization preserves supported routes`() {
        assertEquals("images", invoke<String>("normalizeAPIMode", " Images "))
        assertEquals("apimart", invoke<String>("normalizeAPIMode", "APIMART"))
        assertEquals("runninghub", invoke<String>("normalizeAPIMode", "RunningHub"))
        assertEquals("responses", invoke<String>("normalizeAPIMode", "responses"))
    }

    @Test
    fun `unknown api mode falls back to responses`() {
        assertEquals("responses", invoke<String>("normalizeAPIMode", ""))
        assertEquals("responses", invoke<String>("normalizeAPIMode", "unsupported-provider"))
    }

    @Test
    fun `new submissions reject unsupported api modes instead of silently routing them`() {
        assertEquals("images", invoke<String>("normalizeSubmissionAPIMode", " Images "))
        assertEquals("responses", invoke<String>("normalizeSubmissionAPIMode", "RESPONSES"))
        assertInvocationThrows<IllegalArgumentException>("normalizeSubmissionAPIMode", "")
        assertInvocationThrows<IllegalArgumentException>("normalizeSubmissionAPIMode", "response")
        assertInvocationThrows<IllegalArgumentException>("normalizeSubmissionAPIMode", "unsupported-provider")
    }

    @Test
    fun `pool slot owns the immutable public api label`() {
        assertEquals("FHL1", invoke<String>("apiLabelForAssignment", "images", "https://www.007.team", "spoofed", 1))
        assertEquals("FHL10", invoke<String>("apiLabelForAssignment", " images ", "https://www.007.team/v1", "FHL", 10))
        assertEquals("FHL7", invoke<String>("apiLabelForAssignment", "responses", "https://www.007.team/v1/", "ignored", 7))
        assertEquals("APIMart", invoke<String>("apiLabelForAssignment", "apimart", "https://www.007.team", " APIMart ", 0))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "images", "https://www.007.team", "", 11))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "FHL7", 7))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "FHL7 \u00b7 Responses API", 7))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "FHL7-Images", 7))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "FHL\u200b7", 7))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "Vendor FHL-7", 7))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "F\u200bH-L 7", 7))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "\uFF26\uFF28\uFF2C\uFF17", 7))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "F\uFE0FHL7", 7))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "F\u0301HL7", 7))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "7LH\u202EF", 7))
        assertEquals("FHL", invoke<String>("apiLabelForAssignment", "responses", "https://example.test", "FHL\u06F7", 7))
    }

    @Test
    fun `pool slots accept only official FHL Images or Responses roots`() {
        assertEquals(1, invoke<Int?>("acceptedFHLPoolSlot", " images ", "https://www.007.team", 1))
        assertEquals(10, invoke<Int?>("acceptedFHLPoolSlot", "responses", "https://www.007.team/v1/", 10))
        assertEquals(4, invoke<Int?>("acceptedFHLPoolSlot", "responses", "https://www.007.team:443/v1", 4))

        for (invalidBaseURL in listOf(
            "http://www.007.team",
            "https://www.fhl.mom",
            "https://007.team",
            "https://www.007.team.evil.test",
            "https://www.007.team/v1/images",
            "https://www.007.team/v%31",
            "https://www.007.team?redirect=https://evil.test",
            "https://www.007.team/#fragment",
            "https://user@www.007.team",
            "https://www.007.team:444/v1",
        )) {
            assertNull(invoke<Int?>("acceptedFHLPoolSlot", "images", invalidBaseURL, 1))
        }
        assertNull(invoke<Int?>("acceptedFHLPoolSlot", "apimart", "https://www.007.team", 10))
        assertNull(invoke<Int?>("acceptedFHLPoolSlot", "unsupported-provider", "https://www.007.team", 10))
        assertNull(invoke<Int?>("acceptedFHLPoolSlot", "images", "https://www.007.team", 0))
        assertNull(invoke<Int?>("acceptedFHLPoolSlot", "responses", "https://www.007.team", 11))
    }

    @Test
    fun `new official FHL submissions cannot escape the shared pool`() {
        assertEquals(1, invoke<Int?>("validatedNewSubmissionFHLPoolSlot", "images", "https://www.007.team", 1))
        assertEquals(10, invoke<Int?>("validatedNewSubmissionFHLPoolSlot", "responses", "https://www.007.team/v1", 10))
        assertInvocationThrows<IllegalArgumentException>(
            "validatedNewSubmissionFHLPoolSlot",
            "images",
            "https://www.007.team",
            0,
        )
        assertInvocationThrows<IllegalArgumentException>(
            "validatedNewSubmissionFHLPoolSlot",
            "responses",
            "https://www.007.team/v1",
            11,
        )
        assertNull(invoke<Int?>("validatedNewSubmissionFHLPoolSlot", "responses", "https://example.test/v1", 0))
        assertNull(invoke<Int?>("validatedNewSubmissionFHLPoolSlot", "apimart", "https://www.007.team", 0))
    }

    @Test
    fun `versioned OpenAI compatible roots append exactly one v1 segment`() {
        assertEquals("https://www.007.team", invoke<String>("normalizeBaseURL", " https://www.007.team/v1/ "))
        assertEquals("https://example.test/openai", invoke<String>("normalizeBaseURL", "https://example.test/openai/v1"))
        assertEquals("https://www.007.team", invoke<String>("normalizeBaseURL", "https://www.007.team/"))
        assertEquals("https://v1", invoke<String>("normalizeBaseURL", "https://v1"))
    }

    @Test
    fun `persistent payload freezes api mode and excludes credentials`() {
        val source = JSONObject()
            .put("apiMode", " Images ")
            .put("apiKey", "secret-value")
            .put("baseURL", "https://www.007.team/v1")
            .put("imageBackgroundMode", " TRANSPARENT ")
            .put("imageModelID", "gpt-image-2.5-flare")
            .put("provider", "fhl")
            .put("imageModelValidatedAt", 1234L)
            .put("imageModelCatalogBaseUrl", "https://www.007.team")
            .put("imageModelCatalogProvider", "fhl")
        val stored = invoke<JSONObject>("payloadForPersistence", source, "group-1")

        assertEquals("images", stored.optString("apiMode"))
        assertEquals("group-1", stored.optString("groupId"))
        assertEquals("https://www.007.team/v1", stored.optString("baseURL"))
        assertEquals("transparent", stored.optString("imageBackgroundMode"))
        assertEquals("gpt-image-2.5-flare", stored.optString("imageModelID"))
        assertEquals("fhl", stored.optString("provider"))
        assertEquals(1234L, stored.optLong("imageModelValidatedAt"))
        assertEquals("https://www.007.team", stored.optString("imageModelCatalogBaseUrl"))
        assertEquals("fhl", stored.optString("imageModelCatalogProvider"))
        assertFalse(stored.has("apiKey"))
        assertEquals(" Images ", source.optString("apiMode"))
        assertTrue(source.has("apiKey"))
    }

    @Test
    fun `duplicate submissions wake only groups with pending status`() {
        assertTrue(invoke<Boolean>("hasPendingStatus", "queued"))
        assertTrue(invoke<Boolean>("hasPendingStatus", "running"))
        assertTrue(!invoke<Boolean>("hasPendingStatus", "succeeded"))
        assertTrue(!invoke<Boolean>("hasPendingStatus", null as Any?))
    }

    @Test
    fun `registry retention keeps pending work and allows five hundred terminal groups`() {
        assertEquals(200, AndroidJobSchedulingPolicy.MAX_NON_TERMINAL_SLOTS)
        assertEquals(500, AndroidJobSchedulingPolicy.TERMINAL_GROUP_RETENTION)
        assertTrue(AndroidJobSchedulingPolicy.canAcceptNonTerminal(199, 1))
        assertTrue(!AndroidJobSchedulingPolicy.canAcceptNonTerminal(200, 1))
        assertTrue(AndroidJobSchedulingPolicy.canAcceptNonTerminal(198, 2))
        assertFalse(AndroidJobSchedulingPolicy.canAcceptNonTerminal(199, 2))
    }

    @Test
    fun `registry v1 and v2 snapshots migrate deterministically to v3`() {
        for (sourceVersion in listOf(1, 2)) {
            val migration = AndroidJobSchedulingPolicy.migrateRegistryQueue(
                sourceVersion = sourceVersion,
                supportedVersion = 3,
                currentNextQueueSequence = 99L,
                slots = listOf(
                    AndroidJobSchedulingPolicy.RegistryQueueSlot("job-newer", 0, 200L, 88L),
                    AndroidJobSchedulingPolicy.RegistryQueueSlot("job-older-b", 1, 100L, null),
                    AndroidJobSchedulingPolicy.RegistryQueueSlot("job-older-a", 0, 100L, 77L),
                ),
            )

            assertEquals(listOf(3L, 2L, 1L), migration.queueSequences)
            assertEquals(4L, migration.nextQueueSequence)
        }
    }

    @Test
    fun `registry refuses a future schema instead of downgrading it`() {
        var failure: Throwable? = null
        try {
            AndroidJobSchedulingPolicy.migrateRegistryQueue(4, 3, 1L, emptyList())
        } catch (error: IllegalArgumentException) {
            failure = error
        }

        assertTrue(failure is IllegalArgumentException)
    }

    @Test
    fun `terminal retention keeps all active groups and newest five hundred terminals`() {
        val groups = buildList {
            add(AndroidJobSchedulingPolicy.RegistryRetentionGroup("active", 1L, terminal = false))
            repeat(502) { index ->
                add(AndroidJobSchedulingPolicy.RegistryRetentionGroup("terminal-$index", index.toLong(), terminal = true))
            }
        }
        val dropped = AndroidJobSchedulingPolicy.terminalGroupIdsToDrop(groups)
        assertEquals(listOf("terminal-0", "terminal-1"), dropped)
        assertFalse("active" in dropped)
        assertFalse("terminal-501" in dropped)
    }

    @Test
    fun `cancelled running work retains capacity until its worker settles`() {
        val reservation = AndroidJobSchedulingPolicy.Reservation("running", 1, "pool-1", 1)
        val waiting = AndroidJobSchedulingPolicy.Candidate("waiting", 2, 2, 1, "pool-1", 1)
        val active = MutableList(4) { index ->
            if (index == 0) reservation else AndroidJobSchedulingPolicy.Reservation("running-$index", 1, "pool-1", 1)
        }

        assertFalse(AndroidJobSchedulingPolicy.canReserve(waiting, active))
        active.remove(reservation)
        assertTrue(AndroidJobSchedulingPolicy.canReserve(waiting, active))
    }

    @Test
    fun `fhl images scheduling enforces four per slot and forty total`() {
        val reservations = (1..10).flatMap { slot ->
            (1..4).map { index ->
                AndroidJobSchedulingPolicy.Reservation("running-$slot-$index", slot, "pool-$slot", 1)
            }
        }
        val sameSlot = AndroidJobSchedulingPolicy.Candidate("queued-same", 1, 1, 1, "pool-1", 1)
        val otherSlot = AndroidJobSchedulingPolicy.Candidate("queued-other", 2, 2, 2, "pool-2", 1)
        assertTrue(!AndroidJobSchedulingPolicy.canReserve(sameSlot, reservations))
        assertTrue(!AndroidJobSchedulingPolicy.canReserve(otherSlot, reservations))
        assertEquals(null, AndroidJobSchedulingPolicy.selectNext(listOf(sameSlot, otherSlot), reservations))
    }

    @Test
    fun `FHL Responses pool uses four per slot and forty total`() {
        val queued = mutableListOf<AndroidJobSchedulingPolicy.Candidate>()
        var sequence = 1L
        repeat(4) { round ->
            for (slot in 1..10) {
                assertEquals(
                    slot,
                    invoke<Int?>("acceptedFHLPoolSlot", "responses", "https://www.007.team/v1", slot),
                )
                queued += AndroidJobSchedulingPolicy.Candidate(
                    jobId = "responses-$round-$slot",
                    queueSequence = sequence++,
                    createdAt = sequence,
                    fhlImagesPoolSlot = slot,
                    nonPoolLaneKey = "pool-$slot",
                    nonPoolLimit = 1,
                )
            }
        }
        val active = mutableListOf<AndroidJobSchedulingPolicy.Reservation>()
        repeat(40) {
            val next = AndroidJobSchedulingPolicy.selectNext(queued, active)
            assertTrue(next != null)
            queued.remove(next)
            active += AndroidJobSchedulingPolicy.reservationFor(next!!)
        }

        assertTrue(queued.isEmpty())
        assertEquals(40, active.size)
        for (slot in 1..10) {
            assertEquals(4, active.count { it.fhlImagesPoolSlot == slot })
        }
    }

    @Test
    fun `six FHL Responses tasks in one slot run four and queue two`() {
        val acceptedSlot = invoke<Int?>("acceptedFHLPoolSlot", "responses", "https://www.007.team/v1", 3)
        assertEquals(3, acceptedSlot)
        val queued = MutableList(6) { index ->
            AndroidJobSchedulingPolicy.Candidate(
                jobId = "responses-slot-3-$index",
                queueSequence = (index + 1).toLong(),
                createdAt = (index + 1).toLong(),
                fhlImagesPoolSlot = acceptedSlot,
                nonPoolLaneKey = "pool-3",
                nonPoolLimit = 1,
            )
        }
        val active = mutableListOf<AndroidJobSchedulingPolicy.Reservation>()
        repeat(4) {
            val next = AndroidJobSchedulingPolicy.selectNext(queued, active)
            assertTrue(next != null)
            queued.remove(next)
            active += AndroidJobSchedulingPolicy.reservationFor(next!!)
        }

        assertEquals(4, active.size)
        assertEquals(2, queued.size)
        assertNull(AndroidJobSchedulingPolicy.selectNext(queued, active))
    }

    @Test
    fun `sixty FHL Responses tasks run forty and queue twenty`() {
        val queued = mutableListOf<AndroidJobSchedulingPolicy.Candidate>()
        var sequence = 1L
        repeat(6) { round ->
            for (slot in 1..10) {
                val acceptedSlot = invoke<Int?>("acceptedFHLPoolSlot", "responses", "https://www.007.team", slot)
                assertEquals(slot, acceptedSlot)
                queued += AndroidJobSchedulingPolicy.Candidate(
                    jobId = "responses-$round-$slot",
                    queueSequence = sequence++,
                    createdAt = sequence,
                    fhlImagesPoolSlot = acceptedSlot,
                    nonPoolLaneKey = "pool-$slot",
                    nonPoolLimit = 1,
                )
            }
        }
        val active = mutableListOf<AndroidJobSchedulingPolicy.Reservation>()
        repeat(40) {
            val next = AndroidJobSchedulingPolicy.selectNext(queued, active)
            assertTrue(next != null)
            queued.remove(next)
            active += AndroidJobSchedulingPolicy.reservationFor(next!!)
        }

        assertEquals(40, active.size)
        assertEquals(20, queued.size)
        for (slot in 1..10) {
            assertEquals(4, active.count { it.fhlImagesPoolSlot == slot })
            assertEquals(2, queued.count { it.fhlImagesPoolSlot == slot })
        }
        assertNull(AndroidJobSchedulingPolicy.selectNext(queued, active))
    }

    @Test
    fun `mixed FHL Images and Responses share the same four per slot and forty total capacity`() {
        val active = mutableListOf<AndroidJobSchedulingPolicy.Reservation>()
        for (slot in 1..10) {
            repeat(2) { index ->
                assertEquals(
                    slot,
                    invoke<Int?>("acceptedFHLPoolSlot", "images", "https://www.007.team", slot),
                )
                active += AndroidJobSchedulingPolicy.Reservation("images-$slot-$index", slot, "pool-$slot", 1)
            }
            repeat(2) { index ->
                assertEquals(
                    slot,
                    invoke<Int?>("acceptedFHLPoolSlot", "responses", "https://www.007.team/v1", slot),
                )
                active += AndroidJobSchedulingPolicy.Reservation("responses-$slot-$index", slot, "pool-$slot", 1)
            }
        }

        assertEquals(40, active.size)
        assertFalse(
            AndroidJobSchedulingPolicy.canReserve(
                AndroidJobSchedulingPolicy.Candidate("next-images", 41, 41, 1, "pool-1", 1),
                active,
            ),
        )
        assertFalse(
            AndroidJobSchedulingPolicy.canReserve(
                AndroidJobSchedulingPolicy.Candidate("next-responses", 42, 42, 2, "pool-2", 1),
                active,
            ),
        )
    }

    @Test
    fun `FHL Images and Responses share the same per slot capacity`() {
        val slot = 3
        val active = listOf(
            AndroidJobSchedulingPolicy.Reservation("images-1", slot, "pool-$slot", 1),
            AndroidJobSchedulingPolicy.Reservation("images-2", slot, "pool-$slot", 1),
            AndroidJobSchedulingPolicy.Reservation("responses-1", slot, "pool-$slot", 1),
            AndroidJobSchedulingPolicy.Reservation("responses-2", slot, "pool-$slot", 1),
        )
        for (apiMode in listOf("images", "responses")) {
            val acceptedSlot = invoke<Int?>("acceptedFHLPoolSlot", apiMode, "https://www.007.team/v1", slot)
            val candidate = AndroidJobSchedulingPolicy.Candidate(
                jobId = "next-$apiMode",
                queueSequence = 5,
                createdAt = 5,
                fhlImagesPoolSlot = acceptedSlot,
                nonPoolLaneKey = "pool-$slot",
                nonPoolLimit = 1,
            )
            assertEquals(slot, acceptedSlot)
            assertFalse(AndroidJobSchedulingPolicy.canReserve(candidate, active))
        }
    }

    @Test
    fun `non FHL Responses stay outside a full FHL pool`() {
        val activePool = (1..10).flatMap { slot ->
            (1..4).map { index ->
                AndroidJobSchedulingPolicy.Reservation("pool-$slot-$index", slot, "pool-$slot", 1)
            }
        }
        val acceptedSlot = invoke<Int?>("acceptedFHLPoolSlot", "responses", "https://example.test/v1", 1)
        val direct = AndroidJobSchedulingPolicy.Candidate(
            jobId = "direct-responses",
            queueSequence = 41,
            createdAt = 41,
            fhlImagesPoolSlot = acceptedSlot,
            nonPoolLaneKey = "profile-direct",
            nonPoolLimit = 1,
        )

        assertNull(acceptedSlot)
        assertTrue(AndroidJobSchedulingPolicy.canReserve(direct, activePool))
    }

    @Test
    fun `scheduler skips a full slot but preserves FIFO within each slot`() {
        val active = (1..4).map { index ->
            AndroidJobSchedulingPolicy.Reservation("running-$index", 1, "pool-1", 1)
        }
        val candidates = listOf(
            AndroidJobSchedulingPolicy.Candidate("old-full", 1, 1, 1, "pool-1", 1),
            AndroidJobSchedulingPolicy.Candidate("new-full", 2, 2, 1, "pool-1", 1),
            AndroidJobSchedulingPolicy.Candidate("other-slot", 3, 3, 2, "pool-2", 1),
        )
        assertEquals("other-slot", AndroidJobSchedulingPolicy.selectNext(candidates, active)?.jobId)
    }

    @Test
    fun `pool and direct reservations remain independent and direct lanes cap at two`() {
        val active = listOf(
            AndroidJobSchedulingPolicy.Reservation("direct-1", null, "profile-a", 2),
            AndroidJobSchedulingPolicy.Reservation("pool-1", 1, "pool-1", 1),
        )
        val direct = AndroidJobSchedulingPolicy.Candidate("direct-2", 1, 1, null, "profile-a", 2)
        val directThird = AndroidJobSchedulingPolicy.Candidate("direct-3", 2, 2, null, "profile-a", 2)
        val pool = AndroidJobSchedulingPolicy.Candidate("pool-2", 3, 3, 2, "pool-2", 1)
        assertTrue(AndroidJobSchedulingPolicy.canReserve(direct, active))
        assertTrue(!AndroidJobSchedulingPolicy.canReserve(directThird, active + AndroidJobSchedulingPolicy.Reservation("direct-2", null, "profile-a", 2)))
        assertTrue(AndroidJobSchedulingPolicy.canReserve(pool, active))
    }

    @Test
    fun `a blocked direct profile does not block another profile`() {
        val active = listOf(
            AndroidJobSchedulingPolicy.Reservation("running-a", null, "profile-a", 1),
        )
        val candidates = listOf(
            AndroidJobSchedulingPolicy.Candidate("waiting-a", 1, 1, null, "profile-a", 1),
            AndroidJobSchedulingPolicy.Candidate("waiting-b", 2, 2, null, "profile-b", 2),
        )

        assertEquals("waiting-b", AndroidJobSchedulingPolicy.selectNext(candidates, active)?.jobId)
    }

    @Test
    fun `same direct profile preserves FIFO when its head is blocked`() {
        val active = listOf(
            AndroidJobSchedulingPolicy.Reservation("running-a", null, "profile-a", 1),
        )
        val candidates = listOf(
            AndroidJobSchedulingPolicy.Candidate("old-a", 1, 1, null, "profile-a", 1),
            AndroidJobSchedulingPolicy.Candidate("new-a", 2, 2, null, "profile-a", 2),
        )

        assertNull(AndroidJobSchedulingPolicy.selectNext(candidates, active))
    }

    @Test
    fun `each direct profile enforces its own configured limit`() {
        val active = listOf(
            AndroidJobSchedulingPolicy.Reservation("a-1", null, "profile-a", 1),
            AndroidJobSchedulingPolicy.Reservation("b-1", null, "profile-b", 2),
        )
        val nextA = AndroidJobSchedulingPolicy.Candidate("a-2", 1, 1, null, "profile-a", 2)
        val nextB = AndroidJobSchedulingPolicy.Candidate("b-2", 2, 2, null, "profile-b", 2)
        val thirdB = AndroidJobSchedulingPolicy.Candidate("b-3", 3, 3, null, "profile-b", 2)

        assertFalse(AndroidJobSchedulingPolicy.canReserve(nextA, active))
        assertTrue(AndroidJobSchedulingPolicy.canReserve(nextB, active))
        assertFalse(
            AndroidJobSchedulingPolicy.canReserve(
                thirdB,
                active + AndroidJobSchedulingPolicy.Reservation("b-2", null, "profile-b", 2),
            ),
        )
    }

    @Test
    fun `legacy direct jobs share one conservative lane`() {
        assertEquals(
            AndroidJobSchedulingPolicy.LEGACY_NON_POOL_LANE_KEY,
            AndroidJobSchedulingPolicy.normalizedNonPoolLaneKey("  "),
        )
        val active = listOf(
            AndroidJobSchedulingPolicy.Reservation("legacy-running", null, "", 1),
        )
        val candidate = AndroidJobSchedulingPolicy.Candidate("legacy-waiting", 1, 1, null, " ", 2)

        assertFalse(AndroidJobSchedulingPolicy.canReserve(candidate, active))
        assertNull(AndroidJobSchedulingPolicy.selectNext(listOf(candidate), active))
    }

    @Test
    fun `sixty round robin tasks reserve forty and leave twenty queued`() {
        val queued = mutableListOf<AndroidJobSchedulingPolicy.Candidate>()
        var sequence = 1L
        repeat(6) { round ->
            for (slot in 1..10) {
                queued += AndroidJobSchedulingPolicy.Candidate(
                    jobId = "job-$round-$slot",
                    queueSequence = sequence++,
                    createdAt = sequence,
                    fhlImagesPoolSlot = slot,
                    nonPoolLaneKey = "pool-$slot",
                    nonPoolLimit = 1,
                )
            }
        }
        val active = mutableListOf<AndroidJobSchedulingPolicy.Reservation>()
        repeat(40) {
            val next = AndroidJobSchedulingPolicy.selectNext(queued, active)
            assertTrue(next != null)
            queued.remove(next)
            active += AndroidJobSchedulingPolicy.reservationFor(next!!)
        }
        assertEquals(40, active.size)
        assertEquals(20, queued.size)
        for (slot in 1..10) {
            assertEquals(4, active.count { it.fhlImagesPoolSlot == slot })
        }
        assertNull(AndroidJobSchedulingPolicy.selectNext(queued, active))

        active.removeAt(active.indexOfFirst { it.fhlImagesPoolSlot == 1 })
        val refill = AndroidJobSchedulingPolicy.selectNext(queued, active)
        assertEquals(1, refill?.fhlImagesPoolSlot)
        assertEquals("job-4-1", refill?.jobId)
    }

    @Test
    fun `atomic payload artifacts resolve to the same group id`() {
        assertEquals("group-1", invoke<String?>("payloadGroupIdForArtifact", "group-1.json"))
        assertEquals("group-1", invoke<String?>("payloadGroupIdForArtifact", "group-1.json.bak"))
        assertEquals("group-1", invoke<String?>("payloadGroupIdForArtifact", "group-1.json.new"))
        assertNull(invoke<String?>("payloadGroupIdForArtifact", "unrelated.txt"))
    }

    @Test
    fun `paid generation routes allow exactly one submit attempt`() {
        for (apiMode in listOf("images", "responses", "apimart", "runninghub")) {
            assertEquals(1..1, invoke<IntRange>("paidSubmissionAttemptNumbers", apiMode))
        }
    }

    @Test
    fun `only authenticated direct providers require temporary credentials`() {
        for (apiMode in listOf("images", "responses", "apimart")) {
            assertTrue(invoke<Boolean>("apiModeRequiresCredential", apiMode))
        }
        assertTrue(!invoke<Boolean>("apiModeRequiresCredential", "runninghub"))
    }

    @Test
    fun `apimart paid submission uses one configured base without legacy fallback`() {
        assertEquals(
            listOf("https://api.apimart.ai"),
            invoke<List<String>>("apimartSubmissionBaseURLs", "https://api.apimart.ai/v1"),
        )
        assertEquals(
            listOf("https://example.test/custom"),
            invoke<List<String>>("apimartSubmissionBaseURLs", "https://example.test/custom/v1/"),
        )
    }

    @Test
    fun `paid posts never auto follow redirects while query gets may`() {
        assertTrue(!invoke<Boolean>("shouldFollowRedirect", "POST", "https://example.test"))
        assertTrue(invoke<Boolean>("shouldFollowRedirect", "GET", "https://example.test"))
        assertTrue(!invoke<Boolean>("shouldFollowRedirect", "GET", "https://www.007.team/v1/models"))
        assertTrue(!invoke<Boolean>("shouldFollowRedirect", "GET", "https://WWW.007.TEAM.:443/v1/models"))
        assertTrue(!shouldFollowBridgeRedirect("POST", "https://example.test"))
        assertTrue(shouldFollowBridgeRedirect("GET", "https://example.test"))
        assertTrue(!shouldFollowBridgeRedirect("HEAD", "https://www.007.team/v1/models"))
        assertTrue(!shouldFollowBridgeRedirect("HEAD", "https://WWW.007.TEAM.:443/v1/models"))
    }

    @Test
    fun `same process resumes queued work but interrupts orphan running work`() {
        assertEquals(
            "resume",
            recoveryAction(status = "queued", sameProcess = true, activeWorker = false),
        )
        assertEquals(
            "keep",
            recoveryAction(status = "running", sameProcess = true, activeWorker = true),
        )
        assertEquals(
            "interrupt",
            recoveryAction(status = "running", sameProcess = true, activeWorker = false),
        )
        assertEquals(
            "interrupt",
            recoveryAction(status = "queued", sameProcess = true, activeWorker = false, payloadAvailable = false),
        )
    }

    @Test
    fun `new process interrupts direct paid routes`() {
        for (apiMode in listOf("images", "responses", "runninghub")) {
            assertEquals(
                "interrupt",
                recoveryAction(
                    status = "queued",
                    apiMode = apiMode,
                    sameProcess = false,
                    activeWorker = false,
                    taskId = "upstream-task",
                    baseURL = "https://example.test",
                    credentialAvailable = true,
                ),
            )
        }
    }

    @Test
    fun `new process resumes only a fully recoverable apimart query`() {
        assertEquals(
            "resume_apimart_query",
            recoveryAction(
                status = "running",
                apiMode = "apimart",
                sameProcess = false,
                activeWorker = false,
                taskId = "task-123",
                baseURL = "https://api.apimart.ai",
                credentialAvailable = true,
            ),
        )
        assertEquals(
            "interrupt",
            recoveryAction(status = "running", apiMode = "apimart", sameProcess = false, activeWorker = false, taskId = ""),
        )
        assertEquals(
            "interrupt",
            recoveryAction(status = "running", apiMode = "apimart", sameProcess = false, activeWorker = false, baseURL = ""),
        )
        assertEquals(
            "interrupt",
            recoveryAction(status = "running", apiMode = "apimart", sameProcess = false, activeWorker = false, credentialAvailable = false),
        )
        assertEquals(
            "interrupt",
            recoveryAction(status = "running", apiMode = "apimart", sameProcess = false, activeWorker = false, payloadAvailable = false),
        )
        assertEquals(
            "ignore",
            recoveryAction(status = "succeeded", apiMode = "apimart", sameProcess = false, activeWorker = false),
        )
    }

    @Test
    fun `recovery settles requested cancellation before any resume`() {
        assertEquals(
            "cancel",
            recoveryAction(status = "queued", sameProcess = true, activeWorker = false, cancelRequested = true),
        )
        assertEquals(
            "cancel",
            recoveryAction(status = "running", sameProcess = false, activeWorker = false, cancelRequested = true),
        )
        assertEquals(
            "keep",
            recoveryAction(status = "running", sameProcess = true, activeWorker = true, cancelRequested = true),
        )
    }

    @Test
    fun `worker completion and thread rollback both honor cancellation arbitration`() {
        assertEquals("succeeded", invoke<String>("statusAfterCancellationArbitration", "succeeded", false, false))
        assertEquals("cancelled", invoke<String>("statusAfterCancellationArbitration", "succeeded", true, false))
        assertEquals("cancelled", invoke<String>("statusAfterCancellationArbitration", "failed", false, true))
        assertEquals("queued", invoke<String>("statusAfterCancellationArbitration", "queued", false, false))
        assertEquals("cancelled", invoke<String>("statusAfterCancellationArbitration", "queued", true, false))
    }

    @Test
    fun `scheduler restarts only after a normal exit`() {
        assertTrue(invoke<Boolean>("shouldRestartWorker", true, true))
        assertTrue(!invoke<Boolean>("shouldRestartWorker", true, false))
        assertTrue(!invoke<Boolean>("shouldRestartWorker", false, true))
    }

    @Test
    fun `connection registration closes the cancellation race and compare removes`() {
        val cancelledIds = field<MutableSet<String>>("cancelledJobIds")
        val connections = field<ConcurrentHashMap<String, HttpURLConnection>>("activeConnections")
        val cancelledJobId = "cancelled-registration-test"
        val cancelledConnection = FakeHttpURLConnection()
        cancelledIds.add(cancelledJobId)
        try {
            var cancellationThrown = false
            try {
                invokeVoid("registerActiveConnection", cancelledJobId, cancelledConnection)
            } catch (error: InvocationTargetException) {
                cancellationThrown = error.cause is CancellationException
            }
            assertTrue(cancellationThrown)
            assertTrue(cancelledConnection.disconnected)
            assertTrue(!connections.containsKey(cancelledJobId))
        } finally {
            cancelledIds.remove(cancelledJobId)
            connections.remove(cancelledJobId)?.disconnect()
        }

        val replacementJobId = "compare-remove-test"
        val first = FakeHttpURLConnection()
        val replacement = FakeHttpURLConnection()
        try {
            invokeVoid("registerActiveConnection", replacementJobId, first)
            invokeVoid("registerActiveConnection", replacementJobId, replacement)
            invokeVoid("unregisterActiveConnection", replacementJobId, first)
            assertTrue(first.disconnected)
            assertTrue(connections[replacementJobId] === replacement)
        } finally {
            invokeVoid("unregisterActiveConnection", replacementJobId, replacement)
        }
    }

    @Test
    fun `upstream submit attempt audit excludes credentials and prompts`() {
        val audit = invoke<Map<String, Any>>(
            "upstreamSubmitAttemptAuditFields",
            "job-1",
            "group-1",
            "submission-1",
            "run-1",
            "profile-1",
            "images",
            "FHL7",
            7,
        )

        assertEquals("group-1", audit["groupId"])
        assertEquals("job-1", audit["jobId"])
        assertEquals("submission-1", audit["clientSubmissionId"])
        assertEquals("FHL7", audit["apiLabel"])
        assertEquals("images", audit["apiMode"])
        assertTrue(!audit.containsKey("apiKey"))
        assertTrue(!audit.containsKey("prompt"))
        assertTrue(!audit.containsKey("negativePrompt"))
    }

    @Test
    fun `apimart size mapping keeps aspect and resolution contracts`() {
        assertEquals("16:9", invoke<String>("aspectForAPIMartSize", "3840x2160"))
        assertEquals("4k", invoke<String>("resolutionForAPIMartSize", "3840x2160"))
        assertEquals("9:21", invoke<String>("aspectForAPIMartSize", "9:21@2k"))
        assertEquals("2k", invoke<String>("resolutionForAPIMartSize", "9:21@2k"))
    }

    @Test
    fun `runninghub size mapping respects text and image aspect support`() {
        assertEquals(
            "5:4" to "2k",
            invoke<Pair<String, String>>("runningHubAspectAndResolution", "5:4@2k", "text-to-image"),
        )
        assertEquals(
            "1:1" to "1k",
            invoke<Pair<String, String>>("runningHubAspectAndResolution", "5:4@2k", "image-to-image"),
        )
    }

    @Test
    fun `retry size downgrade preserves orientation`() {
        assertEquals("1024x1024", invoke<String>("stableSizeForRetry", "2880x2880"))
        assertEquals("1536x1024", invoke<String>("stableSizeForRetry", "3456x2304"))
        assertEquals("1024x1536", invoke<String>("stableSizeForRetry", "2304x3456"))
        assertEquals("1024x1024", invoke<String>("stableSizeForRetry", ""))
    }

    @Test
    fun `openai size repair returns aligned in-range dimensions`() {
        assertEquals("auto", invoke<String>("repairSizeForOpenAI", "AUTO"))
        val repaired = invoke<String>("repairSizeForOpenAI", "8000x1000")
        val (width, height) = repaired.split('x').map(String::toInt)
        assertEquals(0, width % 16)
        assertEquals(0, height % 16)
        assertTrue(width <= 3840)
        assertTrue(width.toDouble() / height <= 3.0)
        assertTrue(width * height in 655_360..8_294_400)
    }

    @Test
    fun `partial image count is parsed and clamped`() {
        assertEquals(0, invoke<Int>("normalizePartialImages", -4))
        assertEquals(2, invoke<Int>("normalizePartialImages", "2"))
        assertEquals(3, invoke<Int>("normalizePartialImages", 99))
        assertEquals(1, invoke<Int>("normalizePartialImages", "invalid"))
    }

    @Test
    fun `proxy mode normalization is conservative`() {
        assertEquals("none", invoke<String>("normalizeProxyMode", " NONE "))
        assertEquals("custom", invoke<String>("normalizeProxyMode", "CUSTOM"))
        assertEquals("system", invoke<String>("normalizeProxyMode", ""))
        assertEquals("system", invoke<String>("normalizeProxyMode", "unexpected"))
    }

    @Test
    fun `only the current idle worker generation may stop the foreground service`() {
        assertTrue(invoke("shouldInvokeIdleCallback", 7L, 7L, 7L, false, 0))
        assertFalse(invoke("shouldInvokeIdleCallback", 6L, 7L, 7L, false, 0))
        assertFalse(invoke("shouldInvokeIdleCallback", 7L, 7L, 6L, false, 0))
        assertFalse(invoke("shouldInvokeIdleCallback", 7L, 7L, 7L, true, 0))
        assertFalse(invoke("shouldInvokeIdleCallback", 7L, 7L, 7L, false, 1))
    }

    @Test
    fun `batch seed is positive deterministic and slot-specific`() {
        val first = invoke<Long>("seedForRandomBatchSlot", "job-123", 0)
        val repeated = invoke<Long>("seedForRandomBatchSlot", "job-123", 0)
        val nextSlot = invoke<Long>("seedForRandomBatchSlot", "job-123", 1)

        assertTrue(first > 0)
        assertEquals(first, repeated)
        assertNotEquals(first, nextSlot)
    }

    private fun recoveryAction(
        status: String,
        apiMode: String = "images",
        sameProcess: Boolean,
        activeWorker: Boolean,
        cancelRequested: Boolean = false,
        payloadAvailable: Boolean = true,
        taskId: String = "task-123",
        baseURL: String = "https://api.apimart.ai",
        credentialAvailable: Boolean = true,
    ): String = invoke(
        "pendingRecoveryAction",
        status,
        cancelRequested,
        apiMode,
        sameProcess,
        activeWorker,
        payloadAvailable,
        taskId,
        baseURL,
        credentialAvailable,
    )

    @Suppress("UNCHECKED_CAST")
    private fun <T> field(name: String): T {
        val field = AndroidJobManager::class.java.getDeclaredField(name)
        field.isAccessible = true
        return field.get(AndroidJobManager) as T
    }

    private fun invokeVoid(name: String, vararg arguments: Any?) {
        val method = AndroidJobManager::class.java.declaredMethods.single {
            it.name == name && it.parameterCount == arguments.size
        }
        method.isAccessible = true
        method.invoke(AndroidJobManager, *arguments)
    }

    private inline fun <reified T : Throwable> assertInvocationThrows(name: String, vararg arguments: Any?) {
        try {
            invoke<Any?>(name, *arguments)
            throw AssertionError("Expected ${T::class.java.simpleName} from $name")
        } catch (error: InvocationTargetException) {
            assertTrue(
                "Expected ${T::class.java.name}, got ${error.cause?.javaClass?.name}",
                error.cause is T,
            )
        }
    }

    private fun assertIllegalArgument(block: () -> Unit) {
        try {
            block()
            throw AssertionError("Expected IllegalArgumentException")
        } catch (_: IllegalArgumentException) {
            // Expected fail-closed validation.
        }
    }

    @Suppress("UNCHECKED_CAST")
    private fun <T> invoke(name: String, vararg arguments: Any?): T {
        val method = AndroidJobManager::class.java.declaredMethods.single {
            it.name == name && it.parameterCount == arguments.size
        }
        method.isAccessible = true
        return method.invoke(AndroidJobManager, *arguments) as T
    }

    private class FakeHttpURLConnection : HttpURLConnection(URL("https://example.test")) {
        var disconnected = false

        override fun disconnect() {
            disconnected = true
        }

        override fun usingProxy(): Boolean = false

        override fun connect() = Unit
    }
}
